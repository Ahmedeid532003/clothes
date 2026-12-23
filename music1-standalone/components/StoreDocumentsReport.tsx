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
import { loadStoreDocuments, onProductCanvasAuth } from "@/lib/api/productReports";

export default function StoreDocumentsReport({ lang: t, params: a }) {
  const [n, o] = React.useState(false),
    [l, r] = React.useState(false),
    [i, p] = React.useState("table"),
    [x, j] = React.useState(""),
    [u, y] = React.useState(1),
    [g, w] = React.useState(10),
    [k, M] = React.useState({
      date: true,
      docNo: true,
      docType: true,
      value: true,
      userName: true,
      branchName: true,
    }),
    F = a == null ? undefined : a.selectedProduct,
    c = a == null ? undefined : a.docTypes,
    T = a == null ? undefined : a.fromDate,
    se = a == null ? undefined : a.toDate,
    [B, setDocs] = React.useState([]);
  React.useEffect(() => {
    const stop = onProductCanvasAuth(() => {
      void loadStoreDocuments({ fromDate: T, toDate: se })
        .then((rows) => setDocs(rows))
        .catch((e) => console.error(e));
    });
    return stop;
  }, [T, se]);
  const W = React.useMemo(() => {
      let _ = B;
      if (
        (c &&
          c.length > 0 &&
          (_ = _.filter(
            (oe) =>
              c.includes(oe.docTypeAr) ||
              c.includes(oe.docTypeEn) ||
              c.includes(oe.docTypeCode) ||
              c.includes(oe.docType),
          )),
        x.trim())
      ) {
        const oe = x.trim().toLowerCase();
        _ = _.filter(
          (ne) =>
            ne.docNo.toLowerCase().includes(oe) ||
            ne.userName.toLowerCase().includes(oe) ||
            ne.branchName.toLowerCase().includes(oe) ||
            ne.docType.toLowerCase().includes(oe),
        );
      }
      return _;
    }, [B, c, x]);
  const [f, Z] = React.useState(null);
  const D = Math.ceil(W.length / g) || 1;
  const fe = W.slice((u - 1) * g, u * g);
  const V = W.length;
  const te = W.reduce((_, oe) => _ + (oe.value || 0), 0);
  const ae = React.useMemo(() => W.find((_) => _.docNo === f), [W, f]);
  return jsxs("div", {
    className: "flex flex-col gap-[20px] -mx-[8px]",
    children: [
      jsxs("div", {
        className: "grid grid-cols-1 md:grid-cols-2 gap-4",
        children: [
          jsxs("div", {
            className:
              "bg-white border border-gray-300 hover:border-orange-300 rounded-[12px] h-[84px] p-3 text-left rtl:text-right flex items-center gap-3 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer",
            children: [
              jsx("div", {
                className:
                  "w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center shrink-0",
                children: jsx(Files, { size: 20 }),
              }),
              jsxs("div", {
                className: "flex-1 min-w-0 flex flex-col justify-center mt-1",
                children: [
                  jsx("h4", {
                    className:
                      "text-[11px] font-semibold text-[#141313] mb-1.5 truncate",
                    children:
                      t === "ar" ? "إجمالي المستندات" : "Total Documents",
                  }),
                  jsxs("div", {
                    className: "flex items-center gap-3",
                    children: [
                      jsx("span", {
                        className:
                          "text-sm font-black text-slate-800 tracking-tight",
                        children: V.toLocaleString(),
                      }),
                      jsx("span", {
                        className: "text-[10px] text-slate-400 font-bold",
                        children: t === "ar" ? "مستند" : "Docs",
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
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
                    children: t === "ar" ? "إجمالي القيم" : "Total Values",
                  }),
                  jsxs("div", {
                    className: "flex items-baseline gap-1",
                    children: [
                      jsx("span", {
                        className:
                          "text-sm font-black text-slate-800 tracking-tight",
                        children: te.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        }),
                      }),
                      jsx("span", {
                        className:
                          "text-[10px] text-slate-400 font-bold ml-1 rtl:mr-1",
                        children: t === "ar" ? "ج.م" : "EGP",
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      F &&
        jsx("div", {
          className:
            "bg-orange-50 border border-orange-200 rounded-[8px] px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs -mt-2",
          children: jsxs("div", {
            className: "flex items-center gap-2 flex-wrap",
            children: [
              jsx("div", {
                className:
                  "w-6 h-6 rounded-md bg-orange-500 text-white flex items-center justify-center shrink-0",
                children: jsx(Package, { size: 14 }),
              }),
              jsx("span", {
                className: "font-bold text-slate-700",
                children:
                  t === "ar"
                    ? "عرض المستندات التي تحوي حركة الصنف:"
                    : "Documents containing movement of item:",
              }),
              jsx("span", {
                className:
                  "font-black text-orange-700 bg-white border border-orange-200 px-2 py-0.5 rounded-[4px]",
                children: t === "ar" ? F.nameAr || F.name : F.name || F.nameAr,
              }),
              jsxs("span", {
                className: "font-mono text-slate-500 font-bold",
                children: ["(", F.barcode, ")"],
              }),
            ],
          }),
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
                  jsx(ExportDataButton, {
                    data: W,
                    title:
                      t === "ar"
                        ? "تقرير مستندات المخازن"
                        : "Store Documents Report",
                    lang: t,
                    className: "w-[32px] h-[32px]",
                    hideText: true,
                  }),
                  jsx("button", {
                    onClick: () => p(i === "table" ? "cards" : "table"),
                    className:
                      "h-[32px] px-3 flex items-center justify-center gap-1.5 bg-white border border-gray-300 rounded-[8px] hover:border-orange-400 hover:text-orange-500 text-slate-650 hover:shadow-xs transition cursor-pointer select-none font-black text-[11px]",
                    title: t === "ar" ? "تبديل العرض" : "Toggle View",
                    children:
                      i === "table"
                        ? jsxs(Fragment, {
                            children: [
                              jsx(Grid3x3, {
                                size: 14,
                                className: "text-[#0a1945]",
                              }),
                              jsx("span", {
                                children: t === "ar" ? "بطاقات" : "Cards",
                              }),
                            ],
                          })
                        : jsxs(Fragment, {
                            children: [
                              jsx(List, {
                                size: 14,
                                className: "text-orange-500",
                              }),
                              jsx("span", {
                                children: t === "ar" ? "جدول" : "Table",
                              }),
                            ],
                          }),
                  }),
                  jsx("button", {
                    onClick: () => o(true),
                    className:
                      "h-[32px] w-[32px] flex items-center justify-center bg-white border border-gray-300 rounded-[8px] hover:border-orange-400 hover:text-orange-500 text-slate-650 hover:shadow-xs transition cursor-pointer",
                    title: t === "ar" ? "تخصيص الأعمدة" : "Customize Columns",
                    children: jsx(Settings, {
                      size: 14,
                      className: "text-orange-500",
                    }),
                  }),
                  jsx(ColumnCustomizerModal, {
                    isOpen: n,
                    onClose: () => o(false),
                    customColumnLabels: {
                      date: { en: "Date", ar: "تاريخ" },
                      docNo: { en: "Doc No.", ar: "رقم المستند" },
                      docType: { en: "Type", ar: "نوع المستند" },
                      value: { en: "Value", ar: "قيمة المستند" },
                      userName: { en: "User", ar: "المستخدم" },
                      branchName: { en: "Branch", ar: "الفرع" },
                    },
                    visibleColumns: k,
                    onApply: (_) => {
                      (M(_), o(false));
                    },
                    lang: t,
                    title:
                      t === "ar" ? "شاشة تخصيص الأعمدة" : "Customize Columns",
                    subtitle:
                      t === "ar"
                        ? "تقرير مستندات المخازن"
                        : "Store Documents Report",
                  }),
                ],
              }),
              jsx("div", {
                className:
                  "flex items-center gap-2.5 w-full sm:w-auto flex-1 max-w-md justify-end",
                children: jsxs("div", {
                  className: "relative flex-1 flex items-center max-w-[300px]",
                  children: [
                    jsx(Search, {
                      size: 14,
                      className:
                        "absolute left-3 rtl:right-3 rtl:left-auto text-slate-400 pointer-events-none",
                    }),
                    jsx("input", {
                      type: "text",
                      value: x,
                      onChange: (_) => j(_.target.value),
                      placeholder:
                        t === "ar"
                          ? "البحث برقم المستند..."
                          : "Search by document number...",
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
                    jsx("thead", {
                      className:
                        "sticky top-0 z-30 bg-orange-500 text-white select-none",
                      children: jsxs("tr", {
                        className:
                          "bg-[#FF6900] text-white font-extrabold border-b border-orange-600",
                        children: [
                          jsx("th", {
                            className:
                              "p-2 border border-orange-600 text-center w-10",
                            children: "#",
                          }),
                          k.date &&
                            jsx("th", {
                              className:
                                "p-2 border border-orange-600 text-center",
                              children: t === "ar" ? "تاريخ" : "Date",
                            }),
                          k.docNo &&
                            jsx("th", {
                              className:
                                "p-2 border border-orange-600 text-center",
                              children: t === "ar" ? "رقم المستند" : "Doc No.",
                            }),
                          k.docType &&
                            jsx("th", {
                              className:
                                "p-2 border border-orange-600 text-center",
                              children: t === "ar" ? "نوع المستند" : "Type",
                            }),
                          k.value &&
                            jsx("th", {
                              className:
                                "p-2 border border-orange-600 text-center",
                              children: t === "ar" ? "قيمة المستند" : "Value",
                            }),
                          k.userName &&
                            jsx("th", {
                              className:
                                "p-2 border border-orange-600 text-center",
                              children: t === "ar" ? "المستخدم" : "User",
                            }),
                          k.branchName &&
                            jsx("th", {
                              className:
                                "p-2 border border-orange-600 text-center",
                              children: t === "ar" ? "الفرع" : "Branch",
                            }),
                        ],
                      }),
                    }),
                    jsxs("tbody", {
                      className: "divide-y divide-gray-300",
                      children: [
                        fe.map((_, oe) =>
                          jsxs(
                            "tr",
                            {
                              className:
                                "h-[40px] hover:bg-orange-50/50 transition-colors group",
                              children: [
                                jsx("td", {
                                  className:
                                    "h-[40px] p-2 border border-gray-300 text-center text-slate-400",
                                  children: oe + 1,
                                }),
                                k.date &&
                                  jsx("td", {
                                    className:
                                      "h-[40px] p-2 border border-gray-300 text-center font-mono text-[11px] text-slate-500",
                                    children: _.date,
                                  }),
                                k.docNo &&
                                  jsx("td", {
                                    className:
                                      "h-[40px] p-2 border border-gray-300 text-center",
                                    children: jsx("button", {
                                      onClick: () => Z(_.docNo),
                                      className:
                                        "font-black text-orange-600 hover:text-orange-700 hover:underline transition-colors cursor-pointer",
                                      children: _.docNo,
                                    }),
                                  }),
                                k.docType &&
                                  jsx("td", {
                                    className:
                                      "h-[40px] p-2 border border-gray-300 text-center text-slate-700 font-bold",
                                    children: _.docType,
                                  }),
                                k.value &&
                                  jsx("td", {
                                    className:
                                      "h-[40px] p-2 border border-gray-300 text-center text-emerald-600 font-black",
                                    children: _.value.toLocaleString(
                                      undefined,
                                      { minimumFractionDigits: 2 },
                                    ),
                                  }),
                                k.userName &&
                                  jsx("td", {
                                    className:
                                      "h-[40px] p-2 border border-gray-300 text-center text-slate-600 font-bold",
                                    children: _.userName,
                                  }),
                                k.branchName &&
                                  jsx("td", {
                                    className:
                                      "h-[40px] p-2 border border-gray-300 text-center text-slate-500 text-[11px] font-bold",
                                    children: jsxs("span", {
                                      className:
                                        "flex items-center justify-center gap-1.5",
                                      children: [
                                        jsx(Building2, {
                                          size: 12,
                                          className: "text-slate-400",
                                        }),
                                        _.branchName,
                                      ],
                                    }),
                                  }),
                              ],
                            },
                            _.id,
                          ),
                        ),
                        fe.length === 0 &&
                          jsx("tr", {
                            children: jsx("td", {
                              colSpan: 15,
                              className: "p-8 text-center text-slate-500",
                              children:
                                t === "ar"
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
                  fe.map((_, oe) =>
                    jsxs(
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
                                    children: oe + 1,
                                  }),
                                  jsx("span", {
                                    className:
                                      "text-xs font-mono text-slate-400",
                                    children: _.date,
                                  }),
                                ],
                              }),
                              jsx("button", {
                                onClick: () => Z(_.docNo),
                                className:
                                  "text-[10px] font-black text-orange-600 bg-orange-50 px-2 py-0.5 rounded hover:bg-orange-100 transition-colors cursor-pointer",
                                children: _.docNo,
                              }),
                            ],
                          }),
                          jsx("h4", {
                            className:
                              "font-bold text-sm text-slate-800 mb-4 line-clamp-2",
                            children: _.docType,
                          }),
                          jsxs("div", {
                            className: "space-y-2 text-xs",
                            children: [
                              jsxs("div", {
                                className:
                                  "flex justify-between items-center py-1 border-b border-gray-300",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-500 font-bold",
                                    children:
                                      t === "ar" ? "قيمة المستند" : "Value",
                                  }),
                                  jsx("span", {
                                    className: "font-black text-emerald-600",
                                    children: _.value.toLocaleString(
                                      undefined,
                                      { minimumFractionDigits: 2 },
                                    ),
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className:
                                  "flex justify-between items-center py-1 border-b border-gray-300",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-500 font-bold",
                                    children: t === "ar" ? "المستخدم" : "User",
                                  }),
                                  jsx("span", {
                                    className: "font-black text-slate-700",
                                    children: _.userName,
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className:
                                  "flex justify-between items-center py-1",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-500 font-bold",
                                    children: t === "ar" ? "الفرع" : "Branch",
                                  }),
                                  jsx("span", {
                                    className: "font-black text-slate-500",
                                    children: _.branchName,
                                  }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      },
                      _.id,
                    ),
                  ),
                  fe.length === 0 &&
                    jsx("div", {
                      className:
                        "col-span-full p-8 text-center text-slate-500 bg-white rounded-2xl border border-dashed border-gray-300",
                      children:
                        t === "ar"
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
                  jsx("span", { children: t === "ar" ? "عرض" : "Show" }),
                  jsx("select", {
                    value: g,
                    onChange: (_) => {
                      (w(Number(_.target.value)), y(1));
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
                    children: [5, 10, 25, 50, 100].map((_) =>
                      jsx("option", { value: _, children: _ }, _),
                    ),
                  }),
                  jsx("span", { children: t === "ar" ? "من أصل" : "of" }),
                  jsx("span", {
                    className:
                      "font-mono font-black bg-orange-100/50 border border-orange-200 px-2 py-0.5 rounded text-[#f06424] text-xs h-[24px] flex items-center justify-center",
                    children: W.length,
                  }),
                ],
              }),
              jsxs("div", {
                className: "flex items-center gap-1 select-none",
                dir: "ltr",
                children: [
                  jsx("button", {
                    onClick: () => y((_) => Math.max(1, _ - 1)),
                    disabled: u === 1,
                    className:
                      "p-1 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white text-slate-600 hover:border-orange-400 hover:text-orange-500 transition cursor-pointer flex items-center justify-center w-7 h-7",
                    children: jsx(ChevronLeft, { size: 13, strokeWidth: 2.5 }),
                  }),
                  jsx("div", {
                    className: "flex items-center px-1 gap-1",
                    children: [...Array(D)].map((_, oe) => {
                      const ne = oe + 1;
                      return ne === 1 ||
                        ne === D ||
                        (ne >= u - 1 && ne <= u + 1)
                        ? jsx(
                            "button",
                            {
                              onClick: () => y(ne),
                              className: `w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black font-mono transition-colors cursor-pointer border ${u === ne ? "bg-[#0a1945] text-white border-[#0a1945]" : "bg-white text-[#0a1945] border-gray-300 hover:border-[#0a1945]"}`,
                              children: ne,
                            },
                            ne,
                          )
                        : ne === u - 2 || ne === u + 2
                          ? jsx(
                              "span",
                              {
                                className: "text-slate-400 px-1 text-xs",
                                children: "...",
                              },
                              ne,
                            )
                          : null;
                    }),
                  }),
                  jsx("button", {
                    onClick: () => y((_) => Math.min(D, _ + 1)),
                    disabled: u === D,
                    className:
                      "p-1 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white text-slate-600 hover:border-orange-400 hover:text-orange-500 transition cursor-pointer flex items-center justify-center w-7 h-7",
                    children: jsx(ChevronRight, { size: 13, strokeWidth: 2.5 }),
                  }),
                ],
              }),
            ],
          }),
          f &&
            jsx("div", {
              className:
                "fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm",
              children: jsxs("div", {
                className:
                  "bg-white rounded-3xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-gray-300",
                children: [
                  jsxs("div", {
                    className:
                      "h-14 bg-orange-500 px-6 flex items-center justify-between",
                    children: [
                      jsxs("div", {
                        className: "flex items-center gap-3",
                        children: [
                          jsx("div", {
                            className:
                              "w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center",
                            children: jsx(Files, {
                              size: 18,
                              className: "text-white",
                            }),
                          }),
                          jsx("h3", {
                            className: "text-white font-black text-lg",
                            children:
                              t === "ar"
                                ? `معاينة المستند: ${f}`
                                : `Document Preview: ${f}`,
                          }),
                        ],
                      }),
                      jsx("button", {
                        onClick: () => Z(null),
                        className:
                          "w-8 h-8 flex items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer",
                        children: jsx(XIcon, { size: 20 }),
                      }),
                    ],
                  }),
                  jsx("div", {
                    className: "flex-1 overflow-y-auto p-8 bg-slate-50",
                    children: jsxs("div", {
                      className:
                        "bg-white border border-gray-300 rounded-2xl p-10 shadow-sm max-w-3xl mx-auto min-h-[600px] flex flex-col relative",
                      children: [
                        jsxs("div", {
                          className:
                            "flex justify-between items-start mb-12 border-b border-gray-300 pb-8",
                          children: [
                            jsxs("div", {
                              children: [
                                jsx("h1", {
                                  className:
                                    "text-3xl font-black text-slate-900 mb-2",
                                  children:
                                    t === "ar" ? "اسم الشركة" : "Company Name",
                                }),
                                jsx("p", {
                                  className: "text-slate-500 font-bold text-sm",
                                  children: "Main Branch - Cairo, Egypt",
                                }),
                              ],
                            }),
                            jsxs("div", {
                              className: "text-right rtl:text-left",
                              children: [
                                jsx("div", {
                                  className:
                                    "inline-block px-4 py-1.5 bg-orange-100 text-orange-600 rounded-lg font-black text-sm mb-4",
                                  children: t === "ar" ? "معاينة" : "PREVIEW",
                                }),
                                jsx("p", {
                                  className:
                                    "text-slate-400 font-mono text-[10px]",
                                  children: new Date().toLocaleString(),
                                }),
                              ],
                            }),
                          ],
                        }),
                        jsxs("div", {
                          className: "grid grid-cols-2 gap-8 mb-12 text-sm",
                          children: [
                            jsxs("div", {
                              className: "space-y-4",
                              children: [
                                jsxs("div", {
                                  children: [
                                    jsx("span", {
                                      className:
                                        "text-slate-400 font-bold block mb-1",
                                      children:
                                        t === "ar"
                                          ? "رقم المستند"
                                          : "Document No",
                                    }),
                                    jsx("span", {
                                      className:
                                        "text-slate-900 font-black text-lg",
                                      children:
                                        (ae == null ? undefined : ae.docNo) ||
                                        f,
                                    }),
                                  ],
                                }),
                                jsxs("div", {
                                  children: [
                                    jsx("span", {
                                      className:
                                        "text-slate-400 font-bold block mb-1",
                                      children: t === "ar" ? "التاريخ" : "Date",
                                    }),
                                    jsx("span", {
                                      className: "text-slate-900 font-black",
                                      children:
                                        (ae == null ? undefined : ae.date) ||
                                        "2024-05-20",
                                    }),
                                  ],
                                }),
                              ],
                            }),
                            jsxs("div", {
                              className: "space-y-4 text-right rtl:text-left",
                              children: [
                                jsxs("div", {
                                  children: [
                                    jsx("span", {
                                      className:
                                        "text-slate-400 font-bold block mb-1",
                                      children:
                                        t === "ar" ? "نوع المستند" : "Type",
                                    }),
                                    jsx("span", {
                                      className:
                                        "text-slate-900 font-black text-lg",
                                      children:
                                        (ae == null ? undefined : ae.docType) ||
                                        (t === "ar"
                                          ? "فاتورة مشتريات"
                                          : "Purchase Invoice"),
                                    }),
                                  ],
                                }),
                                jsxs("div", {
                                  children: [
                                    jsx("span", {
                                      className:
                                        "text-slate-400 font-bold block mb-1",
                                      children: t === "ar" ? "الفرع" : "Branch",
                                    }),
                                    jsx("span", {
                                      className: "text-slate-900 font-black",
                                      children:
                                        (ae == null
                                          ? undefined
                                          : ae.branchName) || "فرع سعد زغلول",
                                    }),
                                  ],
                                }),
                              ],
                            }),
                          ],
                        }),
                        jsx("div", {
                          className:
                            "flex-1 border border-gray-300 rounded-xl overflow-hidden mb-8",
                          children: jsxs("table", {
                            className: "w-full text-xs",
                            children: [
                              jsx("thead", {
                                className:
                                  "bg-slate-50 border-b border-gray-300",
                                children: jsxs("tr", {
                                  children: [
                                    jsx("th", {
                                      className:
                                        "p-3 text-left rtl:text-right text-slate-500 font-black uppercase tracking-wider",
                                      children: "#",
                                    }),
                                    jsx("th", {
                                      className:
                                        "p-3 text-left rtl:text-right text-slate-500 font-black uppercase tracking-wider",
                                      children: t === "ar" ? "الصنف" : "Item",
                                    }),
                                    jsx("th", {
                                      className:
                                        "p-3 text-center text-slate-500 font-black uppercase tracking-wider",
                                      children: t === "ar" ? "الكمية" : "Qty",
                                    }),
                                    jsx("th", {
                                      className:
                                        "p-3 text-right rtl:text-left text-slate-500 font-black uppercase tracking-wider",
                                      children: t === "ar" ? "السعر" : "Price",
                                    }),
                                    jsx("th", {
                                      className:
                                        "p-3 text-right rtl:text-left text-slate-500 font-black uppercase tracking-wider",
                                      children:
                                        t === "ar" ? "الاجمالي" : "Total",
                                    }),
                                  ],
                                }),
                              }),
                              jsx("tbody", {
                                className: "divide-y divide-gray-300",
                                children:
                                  ae != null && ae.items && ae.items.length > 0
                                    ? ae.items.map((_, oe) =>
                                        jsxs(
                                          "tr",
                                          {
                                            children: [
                                              jsx("td", {
                                                className: "p-3 text-slate-400",
                                                children: oe + 1,
                                              }),
                                              jsxs("td", {
                                                className:
                                                  "p-3 font-bold text-slate-800",
                                                children: [
                                                  jsx("div", {
                                                    children: _.name,
                                                  }),
                                                  _.barcode &&
                                                    jsx("div", {
                                                      className:
                                                        "text-[10px] text-orange-600 font-mono font-bold",
                                                      children: _.barcode,
                                                    }),
                                                ],
                                              }),
                                              jsx("td", {
                                                className:
                                                  "p-3 text-center font-black text-slate-700",
                                                children: _.qty,
                                              }),
                                              jsx("td", {
                                                className:
                                                  "p-3 text-right rtl:text-left font-black text-slate-700",
                                                children: (
                                                  _.price || 0
                                                ).toFixed(2),
                                              }),
                                              jsx("td", {
                                                className:
                                                  "p-3 text-right rtl:text-left font-black text-slate-900",
                                                children: (
                                                  _.total || 0
                                                ).toFixed(2),
                                              }),
                                            ],
                                          },
                                          _.id || oe,
                                        ),
                                      )
                                    : jsx("tr", {
                                        children: jsx("td", {
                                          colSpan: 5,
                                          className:
                                            "p-6 text-center text-slate-400 font-bold",
                                          children:
                                            t === "ar"
                                              ? "لا توجد أصناف مدخلة"
                                              : "No items found",
                                        }),
                                      }),
                              }),
                            ],
                          }),
                        }),
                        jsx("div", {
                          className:
                            "mt-auto border-t-2 border-dashed border-gray-300 pt-8 flex justify-end",
                          children: jsxs("div", {
                            className: "w-64 space-y-3",
                            children: [
                              jsxs("div", {
                                className: "flex justify-between text-sm",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-400 font-bold",
                                    children:
                                      t === "ar"
                                        ? "الاجمالي الفرعي"
                                        : "Subtotal",
                                  }),
                                  jsx("span", {
                                    className: "text-slate-900 font-black",
                                    children: (
                                      (ae == null ? undefined : ae.value) || 0
                                    ).toLocaleString(undefined, {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    }),
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className: "flex justify-between text-sm",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-400 font-bold",
                                    children: t === "ar" ? "الضريبة" : "Tax",
                                  }),
                                  jsx("span", {
                                    className: "text-slate-900 font-black",
                                    children: "0.00",
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className:
                                  "flex justify-between text-lg pt-3 border-t border-black",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-900 font-black",
                                    children:
                                      t === "ar"
                                        ? "الاجمالي النهائي"
                                        : "GRAND TOTAL",
                                  }),
                                  jsx("span", {
                                    className: "text-orange-600 font-black",
                                    children: (
                                      (ae == null ? undefined : ae.value) || 0
                                    ).toLocaleString(undefined, {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    }),
                                  }),
                                ],
                              }),
                            ],
                          }),
                        }),
                      ],
                    }),
                  }),
                  jsxs("div", {
                    className:
                      "p-4 bg-white border-t border-gray-300 flex justify-end gap-3",
                    children: [
                      jsx("button", {
                        onClick: () => Z(null),
                        className:
                          "px-6 py-2 rounded-xl bg-slate-100 text-slate-600 font-black text-sm hover:bg-slate-200 transition-colors cursor-pointer",
                        children: t === "ar" ? "إغلاق" : "Close",
                      }),
                      jsxs("button", {
                        className:
                          "px-6 py-2 rounded-xl bg-orange-500 text-white font-black text-sm hover:bg-orange-600 transition-all shadow-md shadow-orange-200 flex items-center gap-2 cursor-pointer",
                        children: [
                          jsx(Printer, { size: 16 }),
                          t === "ar" ? "طباعة" : "Print",
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            }),
        ],
      }),
    ],
  });
}
