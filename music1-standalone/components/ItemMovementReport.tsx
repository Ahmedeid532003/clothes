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
import { loadItemMovementLedger, onProductCanvasAuth } from "@/lib/api/productReports";

export default function ItemMovementReport({ lang: t, params: a }) {
  const n = t === "ar",
    [o, l] = React.useState(false),
    [r, i] = React.useState(false),
    [p, x] = React.useState("table"),
    [j, u] = React.useState(""),
    [y, g] = React.useState(1),
    [w, k] = React.useState(10),
    [M, F] = React.useState({
      date: "",
      docNo: "",
      desc: "",
      inQty: "",
      outQty: "",
      balance: "",
    }),
    c = () => {
      F({ date: "", docNo: "", desc: "", inQty: "", outQty: "", balance: "" });
    },
    T = !!(M.date || M.docNo || M.desc || M.inQty || M.outQty || M.balance),
    [se, B] = React.useState({
      id: true,
      barcode: true,
      name: true,
      quantity: true,
      costPrice: true,
      sellPrice: true,
      promoPrice: true,
      group: false,
      supplierName: false,
      department: false,
      brand: false,
    }),
    [W, setLedger] = React.useState([]);
  React.useEffect(() => {
    const stop = onProductCanvasAuth(() => {
      const productId = a?.selectedProduct?.id || a?.productId || "";
      const productQ = a?.selectedProduct?.barcode || a?.selectedProduct?.code || a?.productQuery || "";
      void loadItemMovementLedger({
        product: productId || undefined,
        product_q: productQ || undefined,
        date_from: a?.fromDate,
        date_to: a?.toDate,
      })
        .then((rows) => setLedger(rows))
        .catch((e) => console.error(e));
    });
    return stop;
  }, [a]);
  const f = React.useMemo(() => {
      let te = 0,
        ae = 0,
        _ = 0,
        oe = 0,
        ne = 0,
        le = 0;
      W.forEach((S) => {
        (S.inQty != null &&
          ((te += S.inQty), (ae += S.inQty * (S.inPrice || 0))),
          S.outQty != null &&
            ((_ += S.outQty), (oe += S.outQty * (S.outPrice || 0))),
          S.docNo.startsWith("INV") &&
            ((ne += S.outQty || 0),
            (le += (S.outQty || 0) * (S.outPrice || 0))),
          S.docNo.startsWith("RET") &&
            ((ne -= S.inQty || 0), (le -= (S.inQty || 0) * (S.inPrice || 0))));
      });
      const b = W[W.length - 1],
        he = b ? b.balance : 0,
        v = b ? b.balance * (b.balancePrice || 15) : 0;
      return {
        inQty: te,
        inVal: ae,
        outQty: _,
        outVal: oe,
        salesQty: Math.max(0, ne),
        salesVal: Math.max(0, le),
        currentBalanceQty: he,
        currentBalanceVal: v,
      };
    }, [W]),
    Z = React.useMemo(
      () =>
        W.filter((te) => {
          if (
            a &&
            !a.showFullMovement &&
            ((a.fromDate && te.date < a.fromDate) ||
              (a.toDate && te.date > a.toDate))
          )
            return false;
          if (j.trim()) {
            const ae = j.trim().toLowerCase();
            if (!(
              te.docNo.toLowerCase().includes(ae) ||
              te.date.includes(ae) ||
              (te.descAr && te.descAr.toLowerCase().includes(ae)) ||
              (te.descEn && te.descEn.toLowerCase().includes(ae))
            ))
              return false;
          }
          if (
            (M.date && !te.date.toLowerCase().includes(M.date.toLowerCase())) ||
            (M.docNo && !te.docNo.toLowerCase().includes(M.docNo.toLowerCase()))
          )
            return false;
          if (M.desc) {
            const ae = M.desc.toLowerCase();
            if (!(
              (te.descAr && te.descAr.toLowerCase().includes(ae)) ||
              (te.descEn && te.descEn.toLowerCase().includes(ae))
            ))
              return false;
          }
          return !(
            (M.inQty &&
              te.inQty !== null &&
              !String(te.inQty).includes(M.inQty)) ||
            (M.outQty &&
              te.outQty !== null &&
              !String(te.outQty).includes(M.outQty)) ||
            (M.balance && !String(te.balance).includes(M.balance))
          );
        }),
      [W, j, M],
    ),
    D = Math.ceil(Z.length / w) || 1,
    fe = Z.slice((y - 1) * w, y * w),
    V = React.useMemo(
      () =>
        W.map((te) => ({
          [n ? "التاريخ" : "Date"]: te.date,
          [n ? "رقم المستند" : "Doc No"]: te.docNo,
          [n ? "البيان" : "Description"]: n ? te.descAr : te.descEn,
          [n ? "وارد - كمية" : "Inward Qty"]: te.inQty ?? "",
          [n ? "وارد - سعر" : "Inward Price"]:
            te.inPrice != null ? te.inPrice.toFixed(2) : "",
          [n ? "وارد - إجمالي" : "Inward Total"]:
            te.inQty != null && te.inPrice != null
              ? (te.inQty * te.inPrice).toFixed(2)
              : "",
          [n ? "صادر - كمية" : "Outward Qty"]: te.outQty ?? "",
          [n ? "صادر - سعر" : "Outward Price"]:
            te.outPrice != null ? te.outPrice.toFixed(2) : "",
          [n ? "صادر - إجمالي" : "Outward Total"]:
            te.outQty != null && te.outPrice != null
              ? (te.outQty * te.outPrice).toFixed(2)
              : "",
          [n ? "الرصيد - كمية" : "Balance Qty"]: te.balance,
          [n ? "الرصيد - سعر" : "Balance Price"]: (
            te.balancePrice || 15
          ).toFixed(2),
          [n ? "الرصيد - إجمالي" : "Balance Total"]: (
            te.balance * (te.balancePrice || 15)
          ).toFixed(2),
        })),
      [W, n],
    );
  return jsxs("div", {
    className: "flex flex-col gap-[20px] -mx-[8px]",
    children: [
      jsxs("div", {
        className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4",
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
                    children: n ? "اجمالى وارد" : "Total Inward",
                  }),
                  jsxs("div", {
                    className: "flex items-center gap-3",
                    children: [
                      jsxs("div", {
                        className: "flex flex-col leading-none",
                        children: [
                          jsx("span", {
                            className: "text-[13px] font-black text-slate-800",
                            children: f.inQty.toLocaleString(),
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 mt-1",
                            children: n ? "عدد" : "Count",
                          }),
                        ],
                      }),
                      jsx("div", { className: "w-[1px] h-6 bg-slate-200" }),
                      jsxs("div", {
                        className: "flex flex-col leading-none",
                        children: [
                          jsx("span", {
                            className: "text-[13px] font-black text-slate-800",
                            children: f.inVal.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            }),
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 mt-1",
                            children: n ? "قيمه" : "Value",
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
                    children: n ? "اجمالى صادر" : "Total Outward",
                  }),
                  jsxs("div", {
                    className: "flex items-center gap-3",
                    children: [
                      jsxs("div", {
                        className: "flex flex-col leading-none",
                        children: [
                          jsx("span", {
                            className: "text-[13px] font-black text-slate-800",
                            children: f.outQty.toLocaleString(),
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 mt-1",
                            children: n ? "عدد" : "Count",
                          }),
                        ],
                      }),
                      jsx("div", { className: "w-[1px] h-6 bg-slate-200" }),
                      jsxs("div", {
                        className: "flex flex-col leading-none",
                        children: [
                          jsx("span", {
                            className: "text-[13px] font-black text-slate-800",
                            children: f.outVal.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            }),
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 mt-1",
                            children: n ? "قيمه" : "Value",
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
              "bg-white border border-gray-300 hover:border-orange-300 rounded-[12px] h-[84px] p-3 text-left rtl:text-right flex items-center gap-3 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer",
            children: [
              jsx("div", {
                className:
                  "w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center shrink-0",
                children: jsx(Layers, { size: 20 }),
              }),
              jsxs("div", {
                className: "flex-1 min-w-0 flex flex-col justify-center mt-1",
                children: [
                  jsx("h4", {
                    className:
                      "text-[11px] font-semibold text-[#141313] mb-1.5 truncate",
                    children: n ? "الرصيد الحالى" : "Current Balance",
                  }),
                  jsxs("div", {
                    className: "flex items-center gap-3",
                    children: [
                      jsxs("div", {
                        className: "flex flex-col leading-none",
                        children: [
                          jsx("span", {
                            className: "text-[13px] font-black text-slate-800",
                            children: f.currentBalanceQty.toLocaleString(),
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 mt-1",
                            children: n ? "عدد" : "Count",
                          }),
                        ],
                      }),
                      jsx("div", { className: "w-[1px] h-6 bg-slate-200" }),
                      jsxs("div", {
                        className: "flex flex-col leading-none",
                        children: [
                          jsx("span", {
                            className: "text-[13px] font-black text-slate-800",
                            children: f.currentBalanceVal.toLocaleString(
                              undefined,
                              {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              },
                            ),
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 mt-1",
                            children: n ? "قيمه" : "Value",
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
              "bg-emerald-50/50 border border-emerald-300 hover:border-emerald-400 rounded-[12px] h-[84px] p-3 text-left rtl:text-right flex items-center gap-3 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer",
            children: [
              jsx("div", {
                className:
                  "w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center shrink-0",
                children: jsx(ShoppingCart, { size: 20 }),
              }),
              jsxs("div", {
                className: "flex-1 min-w-0 flex flex-col justify-center mt-1",
                children: [
                  jsx("h4", {
                    className:
                      "text-[11px] font-bold text-emerald-900 mb-1.5 truncate",
                    children: n
                      ? "صافى مبيعات بسعر مستهلك"
                      : "Net Sales at Consumer Price",
                  }),
                  jsxs("div", {
                    className: "flex items-center gap-3",
                    children: [
                      jsxs("div", {
                        className: "flex flex-col leading-none",
                        children: [
                          jsx("span", {
                            className:
                              "text-[13px] font-black text-emerald-900",
                            children: f.salesQty.toLocaleString(),
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-emerald-600 mt-1",
                            children: n ? "عدد" : "Count",
                          }),
                        ],
                      }),
                      jsx("div", { className: "w-[1px] h-6 bg-emerald-200" }),
                      jsxs("div", {
                        className: "flex flex-col leading-none",
                        children: [
                          jsx("span", {
                            className:
                              "text-[13px] font-black text-emerald-900",
                            children: f.salesVal.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            }),
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-emerald-600 mt-1",
                            children: n ? "قيمه" : "Value",
                          }),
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
          "bg-white border border-gray-300 rounded-[8px] overflow-visible shadow-sm relative pt-[13px] mt-[-10px] mb-[0px] h-auto min-h-[427px] flex flex-col",
        children: [
          jsxs("div", {
            className:
              "p-[5px] mt-[-13px] h-[43px] border-b border-[#eaeff2] bg-slate-50/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3.5 w-full rounded-t-[8px]",
            children: [
              jsxs("div", {
                className: "flex items-center gap-2",
                children: [
                  jsx("button", {
                    onClick: () => l(true),
                    className:
                      "w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 rounded-[8px] hover:shadow-xs transition cursor-pointer",
                    title: n ? "تخصيص الأعمدة" : "Columns",
                    children: jsx(Settings, { size: 15 }),
                  }),
                  jsx(ColumnCustomizerModal, {
                    isOpen: o,
                    onClose: () => l(false),
                    customColumnLabels: {
                      id: { en: "#", ar: "#" },
                      barcode: { en: "Barcode", ar: "الباركود" },
                      name: { en: "Item Name / Model", ar: "اسم وموديل الصنف" },
                      quantity: { en: "Quantity", ar: "الكمية" },
                      costPrice: { en: "Purchase Price", ar: "سعر الشراء" },
                      sellPrice: { en: "Sell Price", ar: "سعر البيع" },
                      promoPrice: { en: "Offer Price", ar: "سعر العرض" },
                      group: { en: "Item Group", ar: "مجموعة الصنف" },
                      supplierName: { en: "Supplier Name", ar: "اسم المورد" },
                      department: { en: "Department", ar: "القسم" },
                      brand: { en: "Brand", ar: "البراند" },
                    },
                    visibleColumns: se,
                    onApply: (te) => B(te),
                    lang: t,
                    title: n ? "شاشة تخصيص الأعمدة" : "Customize Columns",
                    subtitle: n ? "تقرير حركة صنف" : "Item Movement Report",
                  }),
                  jsx(ExportDataButton, {
                    data: V,
                    title: n ? "تقرير حركة صنف" : "Item Movement Report",
                    lang: t,
                    className: "w-[32px] h-[32px]",
                    hideText: true,
                  }),
                  jsx("button", {
                    onClick: () => x(p === "table" ? "cards" : "table"),
                    className:
                      "h-[32px] px-3 flex items-center justify-center gap-1.5 bg-white border border-gray-300 rounded-[8px] hover:border-orange-400 hover:text-orange-500 text-slate-650 hover:shadow-xs transition cursor-pointer select-none font-black text-[11px]",
                    title: n ? "تبديل العرض" : "Toggle View",
                    children:
                      p === "table"
                        ? jsxs(Fragment, {
                            children: [
                              jsx(Grid3x3, {
                                size: 14,
                                className: "text-[#0a1945]",
                              }),
                              jsx("span", { children: n ? "بطاقات" : "Cards" }),
                            ],
                          })
                        : jsxs(Fragment, {
                            children: [
                              jsx(List, {
                                size: 14,
                                className: "text-orange-500",
                              }),
                              jsx("span", { children: n ? "جدول" : "Table" }),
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
                    onClick: () => i(!r),
                    className: cn(
                      "w-[32px] h-[32px] flex items-center justify-center rounded-[8px] border transition cursor-pointer select-none",
                      r
                        ? "bg-[#0a1945] text-white border-[#0a1945]"
                        : "bg-white text-orange-500 border-gray-300 hover:border-orange-400",
                    ),
                    title: n ? "بحث متقدم" : "Advanced Search",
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
                        value: j,
                        onChange: (te) => {
                          (u(te.target.value), g(1));
                        },
                        placeholder: n
                          ? "البحث برقم المستند، التاريخ، البيان..."
                          : "Search by Doc No, Date, Description...",
                        className:
                          "w-full text-xs p-2 pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[8px] outline-none focus:border-orange-400 transition h-[32px]",
                      }),
                      j &&
                        jsx("button", {
                          onClick: () => {
                            (u(""), g(1));
                          },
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
          p === "table"
            ? jsx("div", {
                className:
                  "overflow-x-auto max-h-[560px] overflow-y-auto relative bg-white rounded-b-[8px]",
                children: jsx("div", {
                  className:
                    "border border-gray-300 rounded-[8px] overflow-hidden m-2",
                  children: jsxs("table", {
                    dir: n ? "rtl" : "ltr",
                    className:
                      "w-full text-center border-collapse border border-gray-300 text-xs font-bold text-slate-700",
                    children: [
                      jsxs("thead", {
                        className:
                          "sticky top-0 z-30 bg-orange-500 text-white select-none",
                        children: [
                          jsxs("tr", {
                            className:
                              "bg-[#FF6900] text-white font-extrabold border-b border-orange-600",
                            children: [
                              jsx("th", {
                                rowSpan: 2,
                                className:
                                  "py-2 px-[3px] border border-orange-600 text-center whitespace-nowrap w-[1%]",
                                children: n ? "تاريخ" : "Date",
                              }),
                              jsx("th", {
                                rowSpan: 2,
                                className:
                                  "py-2 px-[3px] border border-orange-600 text-center whitespace-nowrap w-[1%]",
                                children: n ? "رقم المستند" : "Doc No.",
                              }),
                              jsx("th", {
                                rowSpan: 2,
                                className:
                                  "py-2 px-3 border border-orange-600 text-right pr-4 min-w-[130px]",
                                children: n ? "بيان" : "Description",
                              }),
                              jsx("th", {
                                colSpan: 3,
                                className:
                                  "p-2 border border-orange-600 text-center",
                                children: n ? "وارد" : "Inward",
                              }),
                              jsx("th", {
                                colSpan: 3,
                                className:
                                  "p-2 border border-orange-600 text-center",
                                children: n ? "صادر" : "Outward",
                              }),
                              jsx("th", {
                                colSpan: 3,
                                className:
                                  "p-2 border border-orange-600 text-center",
                                children: n ? "الرصيد" : "Balance",
                              }),
                            ],
                          }),
                          jsxs("tr", {
                            className:
                              "bg-[#FF6900] text-white font-bold border-b border-orange-600 text-[10px]",
                            children: [
                              jsx("th", {
                                className:
                                  "p-1 border border-orange-600 w-16 text-center",
                                children: n ? "كمية" : "Qty",
                              }),
                              jsx("th", {
                                className:
                                  "p-1 border border-orange-600 w-16 text-center",
                                children: n ? "سعر" : "Price",
                              }),
                              jsx("th", {
                                className:
                                  "p-1 border border-orange-600 w-20 text-center",
                                children: n ? "إجمالي" : "Total",
                              }),
                              jsx("th", {
                                className:
                                  "p-1 border border-orange-600 w-16 text-center",
                                children: n ? "كمية" : "Qty",
                              }),
                              jsx("th", {
                                className:
                                  "p-1 border border-orange-600 w-16 text-center",
                                children: n ? "سعر" : "Price",
                              }),
                              jsx("th", {
                                className:
                                  "p-1 border border-orange-600 w-20 text-center",
                                children: n ? "إجمالي" : "Total",
                              }),
                              jsx("th", {
                                className:
                                  "p-1 border border-orange-600 w-16 text-center",
                                children: n ? "كمية" : "Qty",
                              }),
                              jsx("th", {
                                className:
                                  "p-1 border border-orange-600 w-16 text-center",
                                children: n ? "سعر" : "Price",
                              }),
                              jsx("th", {
                                className:
                                  "p-1 border border-orange-600 w-20 text-center",
                                children: n ? "إجمالي" : "Total",
                              }),
                            ],
                          }),
                          r &&
                            jsxs("tr", {
                              className:
                                "bg-slate-50 border-b border-orange-600 animate-in fade-in slide-in-from-top-1 duration-150 text-[11px] font-normal",
                              children: [
                                jsx("th", {
                                  className:
                                    "p-[1.5px] border border-orange-600 text-center w-[1%] whitespace-nowrap",
                                  children: jsx("input", {
                                    type: "text",
                                    value: M.date,
                                    onChange: (te) => {
                                      (F((ae) => ({
                                        ...ae,
                                        date: te.target.value,
                                      })),
                                        g(1));
                                    },
                                    placeholder: n ? "بحث..." : "Search...",
                                    className:
                                      "w-full h-[34px] bg-transparent border border-transparent rounded-[3px] p-[1.5px] text-[11px] outline-none text-slate-800 text-center font-normal focus:border-[#FF6900] focus:bg-white transition-all placeholder:text-slate-400",
                                  }),
                                }),
                                jsx("th", {
                                  className:
                                    "p-[1.5px] border border-orange-600 text-center w-[1%] whitespace-nowrap",
                                  children: jsx("input", {
                                    type: "text",
                                    value: M.docNo,
                                    onChange: (te) => {
                                      (F((ae) => ({
                                        ...ae,
                                        docNo: te.target.value,
                                      })),
                                        g(1));
                                    },
                                    placeholder: n ? "بحث..." : "Search...",
                                    className:
                                      "w-full h-[34px] bg-transparent border border-transparent rounded-[3px] p-[1.5px] text-[11px] outline-none text-slate-800 text-center font-normal focus:border-[#FF6900] focus:bg-white transition-all placeholder:text-slate-400",
                                  }),
                                }),
                                jsx("th", {
                                  className:
                                    "p-[1.5px] border border-orange-600 text-center",
                                  children: jsxs("div", {
                                    className:
                                      "relative flex items-center h-[34px]",
                                    children: [
                                      jsx("input", {
                                        type: "text",
                                        value: M.desc,
                                        onChange: (te) => {
                                          (F((ae) => ({
                                            ...ae,
                                            desc: te.target.value,
                                          })),
                                            g(1));
                                        },
                                        placeholder: n ? "بحث..." : "Search...",
                                        className:
                                          "w-full h-full bg-transparent border border-transparent rounded-[3px] p-[1.5px] text-[11px] outline-none text-slate-800 text-right pr-6 pl-6 rtl:text-right rtl:pr-6 rtl:pl-6 font-normal focus:border-[#FF6900] focus:bg-white transition-all placeholder:text-slate-400",
                                      }),
                                      jsx(Search, {
                                        size: 12,
                                        className:
                                          "absolute right-2 rtl:left-2 rtl:right-auto text-slate-400 pointer-events-none",
                                      }),
                                      T &&
                                        jsx("button", {
                                          onClick: c,
                                          className:
                                            "absolute left-2 rtl:right-2 rtl:left-auto text-red-500 hover:text-red-700 transition cursor-pointer p-0.5",
                                          title: n
                                            ? "مسح التصفية"
                                            : "Clear Filters",
                                          children: jsx(XIcon, {
                                            size: 14,
                                            className: "stroke-[2.5]",
                                          }),
                                        }),
                                    ],
                                  }),
                                }),
                                jsx("th", {
                                  className:
                                    "p-[1.5px] border border-orange-600 text-center",
                                  children: jsx("input", {
                                    type: "text",
                                    value: M.inQty,
                                    onChange: (te) => {
                                      (F((ae) => ({
                                        ...ae,
                                        inQty: te.target.value,
                                      })),
                                        g(1));
                                    },
                                    placeholder: n ? "بحث..." : "Search...",
                                    className:
                                      "w-full h-[34px] bg-transparent border border-transparent rounded-[3px] p-[1.5px] text-[11px] outline-none text-slate-800 text-center font-normal focus:border-[#FF6900] focus:bg-white transition-all placeholder:text-slate-400",
                                  }),
                                }),
                                jsx("th", {
                                  className:
                                    "p-[1.5px] border border-orange-600 text-center bg-orange-50/20",
                                }),
                                jsx("th", {
                                  className:
                                    "p-[1.5px] border border-orange-600 text-center bg-orange-50/20",
                                }),
                                jsx("th", {
                                  className:
                                    "p-[1.5px] border border-orange-600 text-center",
                                  children: jsx("input", {
                                    type: "text",
                                    value: M.outQty,
                                    onChange: (te) => {
                                      (F((ae) => ({
                                        ...ae,
                                        outQty: te.target.value,
                                      })),
                                        g(1));
                                    },
                                    placeholder: n ? "بحث..." : "Search...",
                                    className:
                                      "w-full h-[34px] bg-transparent border border-transparent rounded-[3px] p-[1.5px] text-[11px] outline-none text-slate-800 text-center font-normal focus:border-[#FF6900] focus:bg-white transition-all placeholder:text-slate-400",
                                  }),
                                }),
                                jsx("th", {
                                  className:
                                    "p-[1.5px] border border-orange-600 text-center bg-orange-50/20",
                                }),
                                jsx("th", {
                                  className:
                                    "p-[1.5px] border border-orange-600 text-center bg-orange-50/20",
                                }),
                                jsx("th", {
                                  className:
                                    "p-[1.5px] border border-orange-600 text-center",
                                  children: jsx("input", {
                                    type: "text",
                                    value: M.balance,
                                    onChange: (te) => {
                                      (F((ae) => ({
                                        ...ae,
                                        balance: te.target.value,
                                      })),
                                        g(1));
                                    },
                                    placeholder: n ? "بحث..." : "Search...",
                                    className:
                                      "w-full h-[34px] bg-transparent border border-transparent rounded-[3px] p-[1.5px] text-[11px] outline-none text-slate-800 text-center font-normal focus:border-[#FF6900] focus:bg-white transition-all placeholder:text-slate-400",
                                  }),
                                }),
                                jsx("th", {
                                  className:
                                    "p-[1.5px] border border-orange-600 text-center bg-orange-50/20",
                                }),
                                jsx("th", {
                                  className:
                                    "p-[1.5px] border border-orange-600 text-center bg-orange-50/20",
                                }),
                              ],
                            }),
                        ],
                      }),
                      jsx("tbody", {
                        className: "divide-y divide-gray-300",
                        children:
                          fe.length === 0
                            ? jsx("tr", {
                                children: jsx("td", {
                                  colSpan: 12,
                                  className:
                                    "p-6 text-center text-slate-400 font-bold",
                                  children: n
                                    ? "لا توجد قيود حركة مخزنية لهذه الفترة والفرع المحددين."
                                    : "No movement records found for selected period & branch.",
                                }),
                              })
                            : fe.map((te, ae) => {
                                const _ =
                                    te.inQty != null && te.inPrice != null
                                      ? te.inQty * te.inPrice
                                      : null,
                                  oe =
                                    te.outQty != null && te.outPrice != null
                                      ? te.outQty * te.outPrice
                                      : null,
                                  ne = te.balance * (te.balancePrice || 15);
                                return jsxs(
                                  "tr",
                                  {
                                    className:
                                      "h-[40px] hover:bg-orange-50/50 text-slate-700 text-[11px] font-bold transition-colors group",
                                    children: [
                                      jsx("td", {
                                        className:
                                          "h-[40px] py-2 px-[3px] border border-gray-300 font-mono text-[12px] text-center text-slate-600 whitespace-nowrap w-[1%]",
                                        children: te.date,
                                      }),
                                      jsx("td", {
                                        className:
                                          "h-[40px] py-2 px-[3px] border border-gray-300 font-mono text-[12px] text-center whitespace-nowrap w-[1%]",
                                        children: jsx("button", {
                                          type: "button",
                                          onClick: () =>
                                            window.open(
                                              "https://images.unsplash.com/photo-1568283094598-8f813bf69b32?w=800&auto=format&fit=crop",
                                              "_blank",
                                            ),
                                          className:
                                            "text-orange-500 hover:text-orange-600 hover:underline font-black cursor-pointer transition-colors",
                                          children: te.docNo,
                                        }),
                                      }),
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-2 border border-gray-300 text-[12px] text-right pr-4 text-slate-800",
                                        children: n ? te.descAr : te.descEn,
                                      }),
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-1 border border-gray-300 font-mono text-[12px] text-center text-emerald-600 font-black",
                                        children:
                                          te.inQty !== null ? te.inQty : "-",
                                      }),
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-1 border border-gray-300 font-mono text-[12px] text-center text-slate-600",
                                        children:
                                          te.inPrice !== null
                                            ? (te.inPrice || 0).toFixed(2)
                                            : "-",
                                      }),
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-1 border border-gray-300 font-mono text-[12px] text-center text-emerald-700 font-black bg-emerald-50/20",
                                        children:
                                          _ !== null
                                            ? _.toLocaleString(undefined, {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                              })
                                            : "-",
                                      }),
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-1 border border-gray-300 font-mono text-[12px] text-center text-red-600 font-black",
                                        children:
                                          te.outQty !== null ? te.outQty : "-",
                                      }),
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-1 border border-gray-300 font-mono text-[12px] text-center text-slate-600",
                                        children:
                                          te.outPrice !== null
                                            ? (te.outPrice || 0).toFixed(2)
                                            : "-",
                                      }),
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-1 border border-gray-300 font-mono text-[12px] text-center text-red-700 font-black bg-rose-50/20",
                                        children:
                                          oe !== null
                                            ? oe.toLocaleString(undefined, {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                              })
                                            : "-",
                                      }),
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-1 border border-gray-300 bg-slate-50 font-mono text-[12px] text-center text-slate-900 font-black",
                                        children: te.balance,
                                      }),
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-1 border border-gray-300 bg-slate-50 font-mono text-[12px] text-center text-slate-700 font-bold",
                                        children: (
                                          te.balancePrice || 15
                                        ).toFixed(2),
                                      }),
                                      jsx("td", {
                                        className:
                                          "h-[40px] p-1 border border-gray-300 bg-orange-50/30 font-mono text-[12px] text-center text-orange-800 font-black",
                                        children: ne.toLocaleString(undefined, {
                                          minimumFractionDigits: 2,
                                          maximumFractionDigits: 2,
                                        }),
                                      }),
                                    ],
                                  },
                                  ae,
                                );
                              }),
                      }),
                      jsx("tfoot", {
                        className:
                          "bg-slate-100 font-black text-slate-800 text-xs border-t-2 border-slate-300",
                        children: jsxs("tr", {
                          className: "h-[42px] bg-slate-100",
                          children: [
                            jsx("td", {
                              colSpan: 3,
                              className:
                                "h-[42px] px-3 py-2 border border-gray-300 text-center font-black text-slate-900 text-xs bg-slate-200/80",
                              children: n ? "اجماليات" : "Totals",
                            }),
                            jsx("td", {
                              className:
                                "h-[42px] p-1 border border-gray-300 font-mono text-[12px] text-center text-emerald-700 font-black bg-emerald-50/60",
                              children: f.inQty.toLocaleString(),
                            }),
                            jsx("td", {
                              className:
                                "h-[42px] p-1 border border-gray-300 font-mono text-[11px] text-center text-slate-400 bg-emerald-50/30",
                              children: "-",
                            }),
                            jsx("td", {
                              className:
                                "h-[42px] p-1 border border-gray-300 font-mono text-[12px] text-center text-emerald-800 font-black bg-emerald-50/60",
                              children: f.inVal.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              }),
                            }),
                            jsx("td", {
                              className:
                                "h-[42px] p-1 border border-gray-300 font-mono text-[12px] text-center text-red-700 font-black bg-rose-50/60",
                              children: f.outQty.toLocaleString(),
                            }),
                            jsx("td", {
                              className:
                                "h-[42px] p-1 border border-gray-300 font-mono text-[11px] text-center text-slate-400 bg-rose-50/30",
                              children: "-",
                            }),
                            jsx("td", {
                              className:
                                "h-[42px] p-1 border border-gray-300 font-mono text-[12px] text-center text-red-800 font-black bg-rose-50/60",
                              children: f.outVal.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              }),
                            }),
                            jsx("td", {
                              className:
                                "h-[42px] p-1 border border-gray-300 font-mono text-[12px] text-center text-slate-900 font-black bg-slate-200/70",
                              children: f.currentBalanceQty.toLocaleString(),
                            }),
                            jsx("td", {
                              className:
                                "h-[42px] p-1 border border-gray-300 font-mono text-[11px] text-center text-slate-400 bg-slate-200/40",
                              children: "-",
                            }),
                            jsx("td", {
                              className:
                                "h-[42px] p-1 border border-gray-300 font-mono text-[12px] text-center text-orange-800 font-black bg-orange-50/50",
                              children: f.currentBalanceVal.toLocaleString(
                                undefined,
                                {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                },
                              ),
                            }),
                          ],
                        }),
                      }),
                    ],
                  }),
                }),
              })
            : jsx("div", {
                className:
                  "p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 bg-slate-50/50 rounded-b-[8px]",
                dir: n ? "rtl" : "ltr",
                children:
                  fe.length === 0
                    ? jsx("div", {
                        className:
                          "col-span-full p-6 text-center text-slate-400 bg-white border border-gray-300 rounded-[8px] font-bold",
                        children: n
                          ? "لا توجد قيود حركة مخزنية لهذه الفترة والفرع المحددين."
                          : "No movement records found for selected period & branch.",
                      })
                    : fe.map((te, ae) => {
                        var b, he;
                        const _ = te.inQty !== null,
                          oe =
                            te.inQty != null && te.inPrice != null
                              ? te.inQty * te.inPrice
                              : null,
                          ne =
                            te.outQty != null && te.outPrice != null
                              ? te.outQty * te.outPrice
                              : null,
                          le = te.balance * (te.balancePrice || 15);
                        return jsxs(
                          "div",
                          {
                            className: cn(
                              "p-4 rounded-[8px] shadow-xs transition-all text-xs font-bold space-y-3 bg-white",
                              _
                                ? "border border-emerald-300 hover:border-emerald-400"
                                : "border border-red-300 hover:border-red-400",
                            ),
                            children: [
                              jsxs("div", {
                                className:
                                  "flex items-center justify-between border-b border-gray-200 pb-2",
                                children: [
                                  jsx("span", {
                                    className: cn(
                                      "px-3 py-1 rounded-full text-[11px] font-black tracking-wide shadow-xs",
                                      _
                                        ? "bg-emerald-500 text-white"
                                        : "bg-red-500 text-white",
                                    ),
                                    children: _
                                      ? n
                                        ? "وارد"
                                        : "Inward"
                                      : n
                                        ? "صادر"
                                        : "Outward",
                                  }),
                                  jsx("div", {
                                    className:
                                      "text-right flex items-center gap-2",
                                    children: jsx("span", {
                                      className:
                                        "font-mono text-[12px] text-slate-500",
                                      children: te.date,
                                    }),
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className: "space-y-2 text-xs",
                                children: [
                                  jsxs("div", {
                                    className:
                                      "flex justify-between items-center py-1 border-b border-gray-100",
                                    children: [
                                      jsx("span", {
                                        className: "text-[11px] text-slate-500",
                                        children: n ? "البيان" : "Description",
                                      }),
                                      jsx("span", {
                                        className:
                                          "text-slate-800 text-xs font-black text-right",
                                        children: n ? te.descAr : te.descEn,
                                      }),
                                    ],
                                  }),
                                  jsxs("div", {
                                    className:
                                      "flex justify-between items-center py-1 border-b border-gray-100",
                                    children: [
                                      jsx("span", {
                                        className: "text-[11px] text-slate-500",
                                        children: n ? "رقم المستند" : "Doc No.",
                                      }),
                                      jsx("button", {
                                        type: "button",
                                        onClick: () =>
                                          window.open(
                                            "https://images.unsplash.com/photo-1568283094598-8f813bf69b32?w=800&auto=format&fit=crop",
                                            "_blank",
                                          ),
                                        className:
                                          "font-mono text-[12px] text-orange-500 hover:text-orange-600 hover:underline font-black cursor-pointer transition-colors",
                                        children: te.docNo,
                                      }),
                                    ],
                                  }),
                                  _
                                    ? jsxs("div", {
                                        className:
                                          "py-1 border-b border-gray-100 space-y-1",
                                        children: [
                                          jsxs("div", {
                                            className:
                                              "flex justify-between items-center",
                                            children: [
                                              jsx("span", {
                                                className:
                                                  "text-[11px] text-slate-500",
                                                children: n
                                                  ? "الكمية الواردة:"
                                                  : "Inward Qty:",
                                              }),
                                              jsx("span", {
                                                className:
                                                  "text-emerald-700 font-mono font-black",
                                                children: te.inQty,
                                              }),
                                            ],
                                          }),
                                          jsxs("div", {
                                            className:
                                              "flex justify-between items-center",
                                            children: [
                                              jsx("span", {
                                                className:
                                                  "text-[11px] text-slate-500",
                                                children: n
                                                  ? "السعر:"
                                                  : "Price:",
                                              }),
                                              jsxs("span", {
                                                className:
                                                  "text-slate-700 font-mono font-bold",
                                                children: [
                                                  "$",
                                                  (b = te.inPrice) == null
                                                    ? undefined
                                                    : b.toFixed(2),
                                                ],
                                              }),
                                            ],
                                          }),
                                          jsxs("div", {
                                            className:
                                              "flex justify-between items-center",
                                            children: [
                                              jsx("span", {
                                                className:
                                                  "text-[11px] text-emerald-800 font-bold",
                                                children: n
                                                  ? "إجمالي الوارد:"
                                                  : "Total Inward:",
                                              }),
                                              jsxs("span", {
                                                className:
                                                  "text-emerald-700 font-mono font-black text-sm",
                                                children: [
                                                  "$",
                                                  oe == null
                                                    ? undefined
                                                    : oe.toLocaleString(
                                                        undefined,
                                                        {
                                                          minimumFractionDigits: 2,
                                                          maximumFractionDigits: 2,
                                                        },
                                                      ),
                                                ],
                                              }),
                                            ],
                                          }),
                                        ],
                                      })
                                    : jsxs("div", {
                                        className:
                                          "py-1 border-b border-gray-100 space-y-1",
                                        children: [
                                          jsxs("div", {
                                            className:
                                              "flex justify-between items-center",
                                            children: [
                                              jsx("span", {
                                                className:
                                                  "text-[11px] text-slate-500",
                                                children: n
                                                  ? "الكمية الصادرة:"
                                                  : "Outward Qty:",
                                              }),
                                              jsx("span", {
                                                className:
                                                  "text-red-700 font-mono font-black",
                                                children: te.outQty,
                                              }),
                                            ],
                                          }),
                                          jsxs("div", {
                                            className:
                                              "flex justify-between items-center",
                                            children: [
                                              jsx("span", {
                                                className:
                                                  "text-[11px] text-slate-500",
                                                children: n
                                                  ? "السعر:"
                                                  : "Price:",
                                              }),
                                              jsxs("span", {
                                                className:
                                                  "text-slate-700 font-mono font-bold",
                                                children: [
                                                  "$",
                                                  (he = te.outPrice) == null
                                                    ? undefined
                                                    : he.toFixed(2),
                                                ],
                                              }),
                                            ],
                                          }),
                                          jsxs("div", {
                                            className:
                                              "flex justify-between items-center",
                                            children: [
                                              jsx("span", {
                                                className:
                                                  "text-[11px] text-red-800 font-bold",
                                                children: n
                                                  ? "إجمالي الصادر:"
                                                  : "Total Outward:",
                                              }),
                                              jsxs("span", {
                                                className:
                                                  "text-red-700 font-mono font-black text-sm",
                                                children: [
                                                  "$",
                                                  ne == null
                                                    ? undefined
                                                    : ne.toLocaleString(
                                                        undefined,
                                                        {
                                                          minimumFractionDigits: 2,
                                                          maximumFractionDigits: 2,
                                                        },
                                                      ),
                                                ],
                                              }),
                                            ],
                                          }),
                                        ],
                                      }),
                                  jsxs("div", {
                                    className:
                                      "pt-1 flex justify-between items-center",
                                    children: [
                                      jsx("span", {
                                        className:
                                          "text-[11px] text-slate-600 font-bold",
                                        children: n
                                          ? "الرصيد بعد الحركة:"
                                          : "Balance:",
                                      }),
                                      jsxs("span", {
                                        className:
                                          "font-mono text-[11px] text-slate-900 bg-slate-100 px-2 py-0.5 rounded font-bold",
                                        children: [
                                          te.balance,
                                          " pcs / ",
                                          jsxs("strong", {
                                            className: "text-orange-700",
                                            children: ["$", le.toFixed(2)],
                                          }),
                                        ],
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                            ],
                          },
                          ae,
                        );
                      }),
              }),
          jsxs("div", {
            className:
              "px-4 pt-[4px] pb-[0px] h-[34px] border-t border-black flex flex-col md:flex-row items-center justify-between gap-4 text-xs bg-slate-50/40 mt-auto rounded-b-[8px] text-slate-600",
            children: [
              jsxs("div", {
                className:
                  "flex items-center gap-1.5 text-slate-500 font-bold font-sans",
                children: [
                  jsx("span", { children: n ? "عرض" : "Show" }),
                  jsx("select", {
                    value: w,
                    onChange: (te) => {
                      (k(Number(te.target.value)), g(1));
                    },
                    className:
                      "font-mono font-black bg-slate-200/50 border border-gray-300 rounded text-[#0a1945] outline-none focus:border-orange-400 cursor-pointer text-xs h-[27px] w-[37px] pt-0 pb-0 pr-[7px] pl-0",
                    children: [5, 10, 25, 50, 100].map((te) =>
                      jsx("option", { value: te, children: te }, te),
                    ),
                  }),
                  jsx("span", { children: n ? "من أصل" : "of" }),
                  jsx("span", {
                    className:
                      "font-mono font-black bg-orange-100/50 border border-orange-200 px-2 py-0.5 rounded text-[#f06424] text-xs h-[24px] flex items-center justify-center",
                    children: Z.length,
                  }),
                ],
              }),
              jsxs("div", {
                className: "flex items-center gap-1 select-none",
                dir: "ltr",
                children: [
                  jsx("button", {
                    onClick: () => g((te) => Math.max(1, te - 1)),
                    disabled: y === 1,
                    className:
                      "p-1 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white text-slate-600 hover:border-orange-400 hover:text-orange-500 transition cursor-pointer flex items-center justify-center w-7 h-7",
                    children: jsx(ChevronLeft, { size: 13, strokeWidth: 2.5 }),
                  }),
                  jsx("div", {
                    className: "flex items-center px-1 gap-1",
                    children: [...Array(D)].map((te, ae) => {
                      const _ = ae + 1;
                      return _ === 1 || _ === D || (_ >= y - 1 && _ <= y + 1)
                        ? jsx(
                            "button",
                            {
                              onClick: () => g(_),
                              className: `w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black font-mono transition-colors cursor-pointer border ${y === _ ? "bg-[#0a1945] text-white border-[#0a1945]" : "bg-white text-[#0a1945] border-gray-300 hover:border-[#0a1945]"}`,
                              children: _,
                            },
                            _,
                          )
                        : _ === y - 2 || _ === y + 2
                          ? jsx(
                              "span",
                              {
                                className: "text-slate-400 px-1 text-xs",
                                children: "...",
                              },
                              _,
                            )
                          : null;
                    }),
                  }),
                  jsx("button", {
                    onClick: () => g((te) => Math.min(D, te + 1)),
                    disabled: y === D,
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
    ],
  });
}
