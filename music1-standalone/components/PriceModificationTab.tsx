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

import PriceModificationCreateCanvas from "./PriceModificationCanvas";
import {
  applyPriceAdjustment,
  fetchPriceAdjustments,
} from "@/lib/api/inventory";
import { whenCanvasAuthReady } from "@/lib/canvas/waitAuth";
import BulkPriceModificationPopup from "./BulkPriceModificationPopup";
import BulkPriceModificationCanvas from "./BulkPriceModificationCanvas";

export function PriceModificationTab({
  lang: t,
  products: a = [],
  setActiveSubTab: n,
  triggerToast: o,
}) {
  const l = t === "ar",
    [r, i] = React.useState(null),
    p = (J) => {
      o ? o(J) : (i(J), setTimeout(() => i(null), 3e3));
    },
    [x, j] = React.useState(null),
    [u, y] = React.useState(null);
  React.useEffect(() => {
    const J = () => {
      (j(null), y(null));
    };
    return (
      x && window.addEventListener("click", J),
      () => window.removeEventListener("click", J)
    );
  }, [x]);
  const [g, w] = React.useState(false),
    [k, M] = React.useState(false),
    [F, c] = React.useState(null),
    [T, se] = React.useState(null),
    [B, W] = React.useState("table"),
    [f, Z] = React.useState(""),
    [D, fe] = React.useState(1),
    [V, te] = React.useState(10),
    [ae, _] = React.useState(false),
    [oe, ne] = React.useState(false),
    [le, b] = React.useState([]),
    [he, v] = React.useState("id"),
    [S, E] = React.useState("desc"),
    [I, re] = React.useState(""),
    [xe, C] = React.useState(""),
    [N, q] = React.useState(""),
    [Y, de] = React.useState(""),
    [z, $] = React.useState(""),
    [H, P] = React.useState(""),
    U = () => {
      (re(""),
        C(""),
        q(""),
        de(""),
        $(""),
        P(""),
        Z(""),
        fe(1),
        p(l ? "تمت إعادة ضبط فلاتر البحث" : "Search filters reset"));
    },
    [X, K] = React.useState({
      select: false,
      actions: true,
      documentId: true,
      date: true,
      username: true,
      type: true,
      adjustmentValue: true,
      itemsCount: true,
      notes: true,
    }),
    [G, Pe] = React.useState([]),
    reloadPriceDocs = React.useCallback(async () => {
      try {
        const data = await fetchPriceAdjustments();
        const rows = (Array.isArray(data) ? data : []).map((row) => ({
          id: row.code || row.id,
          date: (row.created_at || "").slice(0, 10),
          username: row.created_by_name || "—",
          type: row.is_bulk ? "bulk" : "single",
          adjustmentType: row.direction === "decrease" ? "decrease" : "increase",
          adjustmentMethod: row.mode === "percent" ? "percentage" : "value",
          adjustmentValue: Number(row.value) || 0,
          itemsCount: Number(row.products_affected) || 0,
          notes: row.notes || "",
          status: "approved",
        }));
        Pe(rows);
      } catch (e) {
        console.error(e);
      }
    }, []);
  React.useEffect(() => {
    const stop = whenCanvasAuthReady("mahaly-product-auth-ready", () => {
      void reloadPriceDocs();
    });
    return stop;
  }, [reloadPriceDocs]);
  const mapCanvasLinesToPayload = (lines, isBulk, settings) => {
    const first = lines?.[0] || {};
    const mode =
      (settings?.calcMethod || first.calcMethod) === "percentage" ? "percent" : "amount";
    const direction =
      (settings?.modType || first.modType) === "decrease" ? "decrease" : "increase";
    const value = Number(settings?.modValue ?? first.modValue ?? 0) || 0;
    const product_ids = (lines || [])
      .map((ln) => String(ln.productId || ln.id || ""))
      .filter(Boolean);
    return {
      scope: "card",
      mode,
      direction,
      value: String(value),
      product_ids,
      is_bulk: !!isBulk,
      notes: isBulk
        ? l
          ? "تعديل أسعار مجمع للأصناف"
          : "Bulk price modification"
        : l
          ? "تعديل أسعار أصناف فردية"
          : "Single item price adjustment",
    };
  };
  const be = React.useMemo(
      () =>
        G.filter((J) => {
          const ve = f.toLowerCase().trim();
          return !(
            (ve &&
              !(
                J.id.toLowerCase().includes(ve) ||
                J.username.toLowerCase().includes(ve) ||
                J.date.toLowerCase().includes(ve) ||
                String(J.adjustmentValue).includes(ve) ||
                String(J.itemsCount).includes(ve) ||
                (J.notes || "").toLowerCase().includes(ve) ||
                (J.type === "bulk"
                  ? l
                    ? "مجمع"
                    : "bulk"
                  : l
                    ? "فردي"
                    : "single"
                )
                  .toLowerCase()
                  .includes(ve)
              )) ||
            (I && !J.id.toLowerCase().includes(I.toLowerCase().trim())) ||
            (xe &&
              !J.username.toLowerCase().includes(xe.toLowerCase().trim())) ||
            (N && !J.date.includes(N.trim())) ||
            (Y && Y !== "ALL" && J.type !== Y) ||
            (z && !String(J.adjustmentValue).includes(z.trim())) ||
            (H &&
              !(J.notes || "").toLowerCase().includes(H.toLowerCase().trim()))
          );
        }),
      [G, f, I, xe, N, Y, z, H, l],
    ),
    me = React.useMemo(
      () =>
        [...be].sort((J, ve) => {
          let We = J[he] ?? "",
            Fe = ve[he] ?? "";
          return (
            he === "documentId" && ((We = J.id), (Fe = ve.id)),
            typeof We == "number" && typeof Fe == "number"
              ? S === "asc"
                ? We - Fe
                : Fe - We
              : S === "asc"
                ? String(We).localeCompare(String(Fe), "ar")
                : String(Fe).localeCompare(String(We), "ar")
          );
        }),
      [be, he, S],
    ),
    pe = Math.ceil(me.length / V) || 1,
    L = Math.min(D, pe),
    A = (L - 1) * V,
    Ne = me.slice(A, A + V),
    Ae = [
      { key: "documentId", labelAr: "رقم المستند", labelEn: "Document No." },
      { key: "date", labelAr: "التاريخ", labelEn: "Date" },
      { key: "username", labelAr: "المستخدم", labelEn: "User" },
      { key: "type", labelAr: "نوع التعديل", labelEn: "Modification Type" },
      {
        key: "adjustmentValue",
        labelAr: "قيمة التعديل",
        labelEn: "Adjustment Value",
      },
      { key: "itemsCount", labelAr: "عدد الأصناف", labelEn: "Items Count" },
      { key: "notes", labelAr: "ملاحظات / البيان", labelEn: "Notes / Details" },
    ],
    O = (J) => {
      const ve = J === "documentId" ? "id" : J;
      he === ve ? E(S === "asc" ? "desc" : "asc") : (v(ve), E("asc"));
    },
    ie = (J) =>
      he === (J === "documentId" ? "id" : J)
        ? S === "asc"
          ? jsx(ChevronUp, { size: 12, className: "stroke-[3] text-white" })
          : jsx(ChevronDown, { size: 12, className: "stroke-[3] text-white" })
        : jsx(ArrowUpDown, { size: 11, className: "opacity-60 text-white" }),
    Me = () => {
      le.length === Ne.length && Ne.length > 0 ? b([]) : b(Ne.map((J) => J.id));
    },
    we = (J) => {
      le.includes(J) ? b(le.filter((ve) => ve !== J)) : b([...le, J]);
    },
    Q = (J) => {
      confirm(
        l
          ? "هل أنت متأكد من حذف مستند تعديل الأسعار هذا؟"
          : "Are you sure you want to delete this price modification document?",
      ) &&
        (Pe((ve) => ve.filter((We) => We.id !== J)),
        b((ve) => ve.filter((We) => We !== J)),
        p(
          l
            ? "تم حذف مستند تعديل الأسعار بنجاح"
            : "Price modification record deleted successfully",
        ));
    };
  return jsxs("div", {
    className: "space-y-4 font-sans",
    dir: l ? "rtl" : "ltr",
    children: [
      r &&
        jsxs("div", {
          className:
            "fixed bottom-5 left-5 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl z-50 animate-bounce flex items-center gap-2 text-xs font-bold font-sans",
          children: [
            jsx("span", {
              className: "w-2 h-2 rounded-full bg-[#FF6900] animate-pulse",
            }),
            jsx("span", { children: r }),
          ],
        }),
      jsx("div", {
        className:
          "bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px] mb-5",
        children: jsxs("div", {
          className: "flex items-center justify-between h-full gap-4",
          children: [
            jsxs("div", {
              className: "space-y-0.5 overflow-hidden",
              children: [
                jsxs("h2", {
                  className:
                    "text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate",
                  children: [
                    jsx(DollarSign, {
                      className: "w-5 h-5 text-[#FF6900] shrink-0",
                    }),
                    jsx("span", {
                      className: "truncate",
                      children: l
                        ? "تعديل اسعار الاصناف"
                        : "Item Price Modifications",
                    }),
                  ],
                }),
                jsx("p", {
                  className: "text-[10px] sm:text-xs text-slate-500 truncate",
                  children: l
                    ? "اداره وتعديل اسعار بيع المنتجات والاصناف بشكل فردي او مجمع"
                    : "Manage and modify product selling prices individually or in bulk",
                }),
              ],
            }),
            jsxs("div", {
              className: "flex flex-col justify-center gap-1 shrink-0",
              children: [
                jsxs("button", {
                  type: "button",
                  onClick: () => w(true),
                  className:
                    "w-[70px] sm:w-[155px] h-[32px] px-2 text-[10px] sm:text-[11px] font-black text-white bg-[#FF6900] hover:bg-[#e65c00] rounded-[5px] shadow-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all outline-none active:scale-95",
                  title: l
                    ? "إنشاء تعديل أسعار جديد"
                    : "Create New Price Modification",
                  children: [
                    jsx(Plus, { size: 13, className: "shrink-0 stroke-[3]" }),
                    jsx("span", {
                      className: "hidden sm:inline whitespace-nowrap",
                      children: l
                        ? "إنشاء تعديل أسعار جديد"
                        : "New Price Modification",
                    }),
                  ],
                }),
                jsxs("button", {
                  type: "button",
                  onClick: () => M(true),
                  className:
                    "w-[70px] sm:w-[155px] h-[26px] sm:h-[28px] px-2 text-[10px] sm:text-[11px] font-black text-white bg-[#0a1945] hover:bg-[#15275a] rounded-[5px] shadow-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all outline-none active:scale-95",
                  title: l
                    ? "إنشاء تعديل أسعار مجمع"
                    : "Create Bulk Price Modification",
                  children: [
                    jsx(Plus, { size: 13, className: "shrink-0 stroke-[2.5]" }),
                    jsx("span", {
                      className: "hidden sm:inline whitespace-nowrap",
                      children: l
                        ? "إنشاء تعديل أسعار مجمع"
                        : "Bulk Price Modification",
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
      }),
      jsxs("div", {
        className:
          "bg-white rounded-[8px] shadow-sm border border-gray-300 overflow-hidden -mx-[8px] flex flex-col justify-between",
        children: [
          jsxs("div", {
            className:
              "hidden sm:flex h-[50px] px-3 border-b border-gray-200 items-center justify-between gap-3 bg-white shrink-0",
            children: [
              jsxs("div", {
                className: "flex items-center gap-2 shrink-0",
                children: [
                  jsx("button", {
                    type: "button",
                    onClick: () => ne(true),
                    className:
                      "w-[32px] h-[32px] flex items-center justify-center text-[#FF6900] bg-white border border-gray-300 hover:border-[#FF6900] hover:bg-orange-50 rounded-[5px] shadow-none transition-all cursor-pointer active:scale-95 shrink-0",
                    title: l ? "تخصيص الأعمدة" : "Customize Columns",
                    children: jsx(Settings, { size: 15 }),
                  }),
                  jsx(ExportDataButton, {
                    hideText: true,
                    lang: t,
                    title: l
                      ? "سجل تعديل أسعار بيع المنتجات"
                      : "Price Modifications Registry",
                    data: be.map((J, ve) => ({
                      "#": ve + 1,
                      [l ? "رقم المستند" : "Document No"]: J.id,
                      [l ? "التاريخ" : "Date"]: J.date,
                      [l ? "المستخدم" : "User"]: J.username,
                      [l ? "نوع التعديل" : "Type"]:
                        J.type === "bulk"
                          ? l
                            ? "مجمع"
                            : "Bulk"
                          : l
                            ? "فردي"
                            : "Single",
                      [l ? "قيمة التعديل" : "Adjustment"]:
                        `${J.adjustmentType === "decrease" ? "-" : "+"}${J.adjustmentValue}${J.adjustmentMethod === "percentage" ? "%" : l ? " ج.م" : " EGP"}`,
                      [l ? "عدد الأصناف" : "Items Count"]: J.itemsCount,
                      [l ? "ملاحظات" : "Notes"]: J.notes || "--",
                    })),
                    className: "w-[32px] h-[32px] shrink-0",
                    buttonClassName:
                      "rounded-[5px] shadow-none bg-white text-[#FF6900] border border-gray-300 hover:border-orange-400 hover:bg-orange-50 w-[32px] h-[32px] p-0 flex items-center justify-center",
                    onToast: p,
                    onCopy: () =>
                      p(
                        l
                          ? "تم نسخ بيانات تعديلات الأسعار"
                          : "Copied successfully!",
                      ),
                    onPrint: () =>
                      p(l ? "تم فتح خيارات الطباعة" : "Print dialog opened!"),
                  }),
                  le.length > 0 &&
                    jsxs("div", {
                      className:
                        "flex items-center gap-1.5 px-2 py-1 bg-orange-50 border border-orange-200 rounded-[5px] text-xs font-bold text-orange-700 animate-in fade-in duration-150",
                      children: [
                        jsx("span", {
                          children: l
                            ? `تم تحديد: ${le.length}`
                            : `Selected: ${le.length}`,
                        }),
                        jsx("button", {
                          type: "button",
                          onClick: () => {
                            (b([]), K((J) => ({ ...J, select: false })));
                          },
                          className:
                            "text-orange-500 hover:text-red-600 p-0.5 cursor-pointer",
                          title: l ? "إلغاء التحديد" : "Deselect all",
                          children: jsx(XIcon, {
                            size: 12,
                            className: "stroke-[2.5]",
                          }),
                        }),
                      ],
                    }),
                  jsx("button", {
                    type: "button",
                    onClick: () => W(B === "table" ? "cards" : "table"),
                    className:
                      "h-[32px] px-2.5 flex items-center justify-center gap-1.5 text-orange-500 bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 rounded-[5px] shadow-none transition-all cursor-pointer active:scale-95 shrink-0 text-xs font-bold",
                    title:
                      B === "table"
                        ? l
                          ? "عرض البطاقات"
                          : "Cards View"
                        : l
                          ? "عرض الجدول"
                          : "Table View",
                    children:
                      B === "table"
                        ? jsxs(Fragment, {
                            children: [
                              jsx(LayoutGrid, {
                                size: 15,
                                className: "text-[#FF6900]",
                              }),
                              jsx("span", { children: l ? "بطاقات" : "Cards" }),
                            ],
                          })
                        : jsxs(Fragment, {
                            children: [
                              jsx(List, {
                                size: 15,
                                className: "text-[#FF6900]",
                              }),
                              jsx("span", { children: l ? "جدول" : "Table" }),
                            ],
                          }),
                  }),
                ],
              }),
              jsxs("div", {
                className: "flex items-center gap-2",
                children: [
                  jsxs("div", {
                    className: "relative w-[210px]",
                    children: [
                      jsx(Search, {
                        size: 14,
                        className:
                          "absolute left-2.5 rtl:right-2.5 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                      }),
                      jsx("input", {
                        type: "text",
                        placeholder: l
                          ? "بحث برقم المستند أو المستخدم..."
                          : "Search document or user...",
                        value: f,
                        onChange: (J) => {
                          (Z(J.target.value), fe(1));
                        },
                        className:
                          "w-full h-[32px] text-xs pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900] transition-colors font-bold text-slate-700 shadow-none",
                      }),
                      f &&
                        jsx("button", {
                          type: "button",
                          onClick: () => {
                            (Z(""), fe(1));
                          },
                          className:
                            "absolute right-2 rtl:left-2 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer",
                          children: jsx(XIcon, { size: 12 }),
                        }),
                    ],
                  }),
                  jsx("button", {
                    type: "button",
                    onClick: () => _(!ae),
                    className: cn(
                      "w-[32px] h-[32px] flex items-center justify-center rounded-[5px] border transition-all cursor-pointer active:scale-95 shrink-0 shadow-none",
                      ae
                        ? "bg-[#0a1945] text-white border-[#0a1945]"
                        : "bg-white text-[#FF6900] border-gray-300 hover:border-orange-400 hover:bg-orange-50",
                    ),
                    title: l ? "بحث متقدم بالأعمدة" : "Advanced Column Search",
                    children: jsx(Filter, { size: 14 }),
                  }),
                ],
              }),
            ],
          }),
          jsxs("div", {
            className:
              "sm:hidden flex flex-col gap-2 p-2.5 bg-white border-b border-gray-200",
            children: [
              jsxs("div", {
                className: "flex items-center gap-2 w-full",
                children: [
                  jsx(ExportDataButton, {
                    hideText: true,
                    lang: t,
                    title: l
                      ? "سجل تعديل أسعار بيع المنتجات"
                      : "Price Modifications Registry",
                    data: be.map((J, ve) => ({
                      "#": ve + 1,
                      [l ? "رقم المستند" : "Document No"]: J.id,
                      [l ? "التاريخ" : "Date"]: J.date,
                      [l ? "المستخدم" : "User"]: J.username,
                      [l ? "قيمة التعديل" : "Adjustment"]: J.adjustmentValue,
                    })),
                    onToast: p,
                  }),
                  jsxs("div", {
                    className: "relative flex-1 min-w-0",
                    children: [
                      jsx(Search, {
                        size: 14,
                        className:
                          "absolute left-2.5 rtl:right-2.5 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                      }),
                      jsx("input", {
                        type: "text",
                        placeholder: l
                          ? "بحث في تعديلات الأسعار..."
                          : "Search...",
                        value: f,
                        onChange: (J) => {
                          (Z(J.target.value), fe(1));
                        },
                        className:
                          "w-full h-[36px] text-xs pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900] transition-colors font-bold text-slate-700",
                      }),
                      f &&
                        jsx("button", {
                          type: "button",
                          onClick: () => Z(""),
                          className:
                            "absolute right-2 rtl:left-2 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 p-1 cursor-pointer",
                          children: jsx(XIcon, { size: 12 }),
                        }),
                    ],
                  }),
                  jsx("button", {
                    type: "button",
                    onClick: () => ne(true),
                    className:
                      "w-[36px] h-[36px] flex items-center justify-center text-[#FF6900] bg-white border border-gray-300 hover:border-[#FF6900] hover:bg-orange-50 rounded-[5px] shadow-none transition-colors cursor-pointer shrink-0",
                    title: l ? "تخصيص الأعمدة" : "Customize Columns",
                    children: jsx(Settings, { size: 16 }),
                  }),
                ],
              }),
              le.length > 0 &&
                jsxs("div", {
                  className:
                    "w-full flex items-center justify-between px-3 py-1.5 bg-orange-50 border border-orange-200 rounded-[5px] text-xs font-bold text-orange-700 animate-in fade-in duration-200 mt-1",
                  children: [
                    jsx("span", {
                      children: l
                        ? `تم تحديد: ${le.length}`
                        : `Selected: ${le.length}`,
                    }),
                    jsx("button", {
                      type: "button",
                      onClick: () => {
                        (b([]), K((J) => ({ ...J, select: false })));
                      },
                      className:
                        "text-orange-500 hover:text-red-600 p-1 cursor-pointer flex items-center gap-1",
                      title: l ? "إلغاء تحديد الكل" : "Deselect all",
                      children: jsx(XIcon, { size: 14 }),
                    }),
                  ],
                }),
            ],
          }),
          jsx(ColumnCustomizerModal, {
            isOpen: oe,
            onClose: () => ne(false),
            columns: Ae,
            visibleColumns: X,
            onApply: (J) => K((ve) => ({ ...ve, ...J })),
            lang: t,
            title: l ? "شاشة تخصيص الأعمدة" : "Customize Columns",
            subtitle: l ? "تعديل اسعار الاصناف" : "Item Price Modifications",
          }),
          B === "table"
            ? jsx("div", {
                className:
                  "hidden sm:block overflow-x-auto relative bg-white min-h-[380px]",
                children: jsxs("table", {
                  className:
                    "w-full text-left rtl:text-right text-xs table-auto",
                  children: [
                    jsxs("thead", {
                      className:
                        "bg-[#FF6900] text-white uppercase font-sans tracking-wide border-b border-[#FF6900] select-none",
                      children: [
                        jsxs("tr", {
                          children: [
                            X.actions &&
                              jsx("th", {
                                className:
                                  "w-[40px] min-w-[40px] max-w-[40px] py-2 text-center p-0 font-bold border-e border-orange-400/50",
                                children:
                                  ae &&
                                  jsx("button", {
                                    type: "button",
                                    onClick: U,
                                    className:
                                      "w-5 h-5 mx-auto flex items-center justify-center text-white hover:text-red-200 bg-red-600/80 hover:bg-red-700 rounded transition-colors cursor-pointer",
                                    title: l
                                      ? "تصفير كل فلاتر البحث"
                                      : "Reset all search filters",
                                    children: jsx(XIcon, {
                                      size: 13,
                                      className: "stroke-[3]",
                                    }),
                                  }),
                              }),
                            (X.select || le.length > 0) &&
                              jsx("th", {
                                className:
                                  "w-[36px] min-w-[36px] max-w-[36px] text-center p-1.5 border-e border-orange-400/50",
                                children: jsx("div", {
                                  className: "flex items-center justify-center",
                                  children: jsx("button", {
                                    type: "button",
                                    onClick: Me,
                                    className:
                                      "w-4 h-4 rounded-[3px] bg-white border border-white/80 flex items-center justify-center cursor-pointer transition-all",
                                    title:
                                      le.length === Ne.length && Ne.length > 0
                                        ? l
                                          ? "إلغاء تحديد الكل"
                                          : "Deselect all"
                                        : l
                                          ? "تحديد الكل"
                                          : "Select all",
                                    children:
                                      le.length === Ne.length && Ne.length > 0
                                        ? jsx("div", {
                                            className:
                                              "w-full h-full bg-[#FF6900] rounded-[2px] flex items-center justify-center text-white",
                                            children: jsx(Check, {
                                              size: 11,
                                              className: "stroke-[3.5]",
                                            }),
                                          })
                                        : le.length > 0
                                          ? jsx("div", {
                                              className:
                                                "w-full h-full bg-[#FF6900] rounded-[2px] flex items-center justify-center text-white",
                                              children: jsx(Minus, {
                                                size: 11,
                                                className: "stroke-[3.5]",
                                              }),
                                            })
                                          : null,
                                  }),
                                }),
                              }),
                            X.documentId &&
                              jsx("th", {
                                onClick: () => O("documentId"),
                                className:
                                  "py-2.5 px-3 font-black border-e border-orange-400/50 whitespace-nowrap text-white text-center w-[120px] cursor-pointer hover:bg-orange-600 transition-colors select-none",
                                title: l
                                  ? "ترتيب حسب رقم المستند"
                                  : "Sort by Document No",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1.5",
                                  children: [
                                    jsx("span", {
                                      children: l
                                        ? "رقم المستند"
                                        : "Document No",
                                    }),
                                    ie("documentId"),
                                  ],
                                }),
                              }),
                            X.date &&
                              jsx("th", {
                                onClick: () => O("date"),
                                className:
                                  "py-2.5 px-3 font-black border-e border-orange-400/50 whitespace-nowrap text-white text-center w-[110px] cursor-pointer hover:bg-orange-600 transition-colors select-none",
                                title: l ? "ترتيب حسب التاريخ" : "Sort by Date",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1.5",
                                  children: [
                                    jsx("span", {
                                      children: l ? "تاريخ" : "Date",
                                    }),
                                    ie("date"),
                                  ],
                                }),
                              }),
                            X.username &&
                              jsx("th", {
                                onClick: () => O("username"),
                                className:
                                  "py-2.5 px-3 font-black border-e border-orange-400/50 whitespace-nowrap text-white cursor-pointer hover:bg-orange-600 transition-colors select-none",
                                title: l
                                  ? "ترتيب حسب المستخدم"
                                  : "Sort by User",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-between gap-1.5",
                                  children: [
                                    jsx("span", {
                                      children: l ? "المستخدم" : "User",
                                    }),
                                    ie("username"),
                                  ],
                                }),
                              }),
                            X.type &&
                              jsx("th", {
                                onClick: () => O("type"),
                                className:
                                  "py-2.5 px-3 font-black border-e border-orange-400/50 whitespace-nowrap text-white text-center w-[110px] cursor-pointer hover:bg-orange-600 transition-colors select-none",
                                title: l
                                  ? "ترتيب حسب نوع التعديل"
                                  : "Sort by Type",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1.5",
                                  children: [
                                    jsx("span", {
                                      children: l ? "نوع التعديل" : "Type",
                                    }),
                                    ie("type"),
                                  ],
                                }),
                              }),
                            X.adjustmentValue &&
                              jsx("th", {
                                onClick: () => O("adjustmentValue"),
                                className:
                                  "py-2.5 px-3 font-black border-e border-orange-400/50 whitespace-nowrap text-white text-center w-[120px] cursor-pointer hover:bg-orange-600 transition-colors select-none",
                                title: l
                                  ? "ترتيب حسب قيمة التعديل"
                                  : "Sort by Adjustment Value",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1.5",
                                  children: [
                                    jsx("span", {
                                      children: l
                                        ? "قيمة التعديل"
                                        : "Adjustment",
                                    }),
                                    ie("adjustmentValue"),
                                  ],
                                }),
                              }),
                            X.itemsCount &&
                              jsx("th", {
                                onClick: () => O("itemsCount"),
                                className:
                                  "py-2.5 px-3 font-black border-e border-orange-400/50 whitespace-nowrap text-white text-center w-[95px] cursor-pointer hover:bg-orange-600 transition-colors select-none",
                                title: l
                                  ? "ترتيب حسب عدد الأصناف"
                                  : "Sort by Items Count",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1.5",
                                  children: [
                                    jsx("span", {
                                      children: l ? "الأصناف" : "Items",
                                    }),
                                    ie("itemsCount"),
                                  ],
                                }),
                              }),
                            X.notes &&
                              jsx("th", {
                                className:
                                  "py-2.5 px-3 font-black border-e border-orange-400/50 whitespace-nowrap text-white text-start select-none",
                                children: jsx("span", {
                                  children: l
                                    ? "ملاحظات / البيان"
                                    : "Notes / Description",
                                }),
                              }),
                          ],
                        }),
                        ae &&
                          jsxs("tr", {
                            className:
                              "bg-orange-50/90 text-slate-700 border-b border-gray-300 animate-in fade-in slide-in-from-top-1 duration-150",
                            children: [
                              X.actions &&
                                jsx("td", {
                                  className:
                                    "w-[40px] min-w-[40px] max-w-[40px] p-[1.5px] text-center border-e border-gray-200",
                                  children: jsx("button", {
                                    type: "button",
                                    onClick: U,
                                    className:
                                      "w-6 h-6 mx-auto flex items-center justify-center text-red-500 hover:text-red-700 rounded transition-colors cursor-pointer",
                                    title: l
                                      ? "تصفير كل فلاتر البحث"
                                      : "Reset all search filters",
                                    children: jsx(XIcon, {
                                      size: 15,
                                      className: "stroke-[2.5]",
                                    }),
                                  }),
                                }),
                              (X.select || le.length > 0) &&
                                jsx("td", {
                                  className:
                                    "w-[36px] min-w-[36px] max-w-[36px] p-1 border-e border-gray-200",
                                }),
                              X.documentId &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border-e border-gray-200",
                                  children: jsxs("div", {
                                    className: "relative flex items-center",
                                    children: [
                                      jsx("input", {
                                        type: "text",
                                        value: I || "",
                                        onChange: (J) => {
                                          (re(J.target.value), fe(1));
                                        },
                                        placeholder: l ? "بحث..." : "Search...",
                                        className:
                                          "w-full h-[34px] px-2 rtl:pl-7 rtl:pr-2 ltr:pr-7 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none transition-colors font-bold text-slate-700 placeholder:text-slate-400 placeholder:font-normal text-xs text-center",
                                      }),
                                      jsx(Search, {
                                        size: 12,
                                        className:
                                          "absolute rtl:left-2 ltr:right-2 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                }),
                              X.date &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border-e border-gray-200",
                                  children: jsx("div", {
                                    className: "relative flex items-center",
                                    children: jsx("input", {
                                      type: "date",
                                      value: N || "",
                                      onChange: (J) => {
                                        (q(J.target.value), fe(1));
                                      },
                                      className:
                                        "w-full h-[34px] px-1 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none transition-colors font-bold text-slate-700 text-xs text-center font-mono cursor-pointer",
                                    }),
                                  }),
                                }),
                              X.username &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border-e border-gray-200",
                                  children: jsxs("div", {
                                    className: "relative flex items-center",
                                    children: [
                                      jsx("input", {
                                        type: "text",
                                        value: xe || "",
                                        onChange: (J) => {
                                          (C(J.target.value), fe(1));
                                        },
                                        placeholder: l ? "بحث..." : "Search...",
                                        className:
                                          "w-full h-[34px] px-2 rtl:pl-7 rtl:pr-2 ltr:pr-7 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none transition-colors font-bold text-slate-700 placeholder:text-slate-400 placeholder:font-normal text-xs text-start",
                                      }),
                                      jsx(Search, {
                                        size: 12,
                                        className:
                                          "absolute rtl:left-2 ltr:right-2 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                }),
                              X.type &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border-e border-gray-200",
                                  children: jsxs("select", {
                                    value: Y || "ALL",
                                    onChange: (J) => {
                                      (de(J.target.value), fe(1));
                                    },
                                    className:
                                      "w-full h-[34px] px-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none transition-colors font-bold text-slate-700 text-xs cursor-pointer text-center",
                                    children: [
                                      jsx("option", {
                                        value: "ALL",
                                        children: l ? "الكل" : "All",
                                      }),
                                      jsx("option", {
                                        value: "single",
                                        children: l ? "فردي" : "Single",
                                      }),
                                      jsx("option", {
                                        value: "bulk",
                                        children: l ? "مجمع" : "Bulk",
                                      }),
                                    ],
                                  }),
                                }),
                              X.adjustmentValue &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border-e border-gray-200",
                                  children: jsxs("div", {
                                    className: "relative flex items-center",
                                    children: [
                                      jsx("input", {
                                        type: "text",
                                        value: z || "",
                                        onChange: (J) => {
                                          ($(J.target.value), fe(1));
                                        },
                                        placeholder: l ? "بحث..." : "Search...",
                                        className:
                                          "w-full h-[34px] px-2 rtl:pl-7 rtl:pr-2 ltr:pr-7 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none transition-colors font-bold text-slate-700 placeholder:text-slate-400 placeholder:font-normal text-xs text-center",
                                      }),
                                      jsx(Search, {
                                        size: 12,
                                        className:
                                          "absolute rtl:left-2 ltr:right-2 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                }),
                              X.itemsCount &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border-e border-gray-200",
                                }),
                              X.notes &&
                                jsx("td", {
                                  className:
                                    "p-[1.5px] border-e border-gray-200",
                                  children: jsxs("div", {
                                    className: "relative flex items-center",
                                    children: [
                                      jsx("input", {
                                        type: "text",
                                        value: H || "",
                                        onChange: (J) => {
                                          (P(J.target.value), fe(1));
                                        },
                                        placeholder: l ? "بحث..." : "Search...",
                                        className:
                                          "w-full h-[34px] px-2 rtl:pl-7 rtl:pr-2 ltr:pr-7 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none transition-colors font-bold text-slate-700 placeholder:text-slate-400 placeholder:font-normal text-xs text-start",
                                      }),
                                      jsx(Search, {
                                        size: 12,
                                        className:
                                          "absolute rtl:left-2 ltr:right-2 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                }),
                            ],
                          }),
                      ],
                    }),
                    jsxs("tbody", {
                      className: "divide-y divide-gray-200",
                      children: [
                        Ne.map((J, ve) => {
                          const We = le.includes(J.id);
                          return jsxs(
                            "tr",
                            {
                              onClick: () => we(J.id),
                              className: cn(
                                "h-[40px] transition-colors cursor-pointer select-none",
                                We
                                  ? "bg-orange-50/80 hover:bg-orange-100/70 border-orange-200"
                                  : ve % 2 === 0
                                    ? "bg-white hover:bg-slate-50"
                                    : "bg-slate-50/40 hover:bg-slate-100/60",
                              ),
                              children: [
                                X.actions &&
                                  jsx("td", {
                                    className:
                                      "w-[40px] min-w-[40px] max-w-[40px] h-[41px] text-center p-0.5 border-e border-gray-200",
                                    onClick: (Fe) => Fe.stopPropagation(),
                                    children: jsx("button", {
                                      type: "button",
                                      onClick: (Fe) => {
                                        if ((Fe.stopPropagation(), x === J.id))
                                          (j(null), y(null));
                                        else {
                                          const Se =
                                              Fe.currentTarget.getBoundingClientRect(),
                                            Le = t === "ar";
                                          (j(J.id),
                                            y({
                                              top: Se.bottom + 4,
                                              left: Le
                                                ? undefined
                                                : Math.max(
                                                    10,
                                                    Math.min(
                                                      Se.left,
                                                      window.innerWidth - 190,
                                                    ),
                                                  ),
                                              right: Le
                                                ? Math.max(
                                                    10,
                                                    Math.min(
                                                      window.innerWidth -
                                                        Se.right,
                                                      window.innerWidth - 190,
                                                    ),
                                                  )
                                                : undefined,
                                            }));
                                        }
                                      },
                                      className: cn(
                                        "w-[28px] h-[28px] rounded-[4px] flex items-center justify-center transition-all duration-150 cursor-pointer mx-auto",
                                        x === J.id
                                          ? "border border-[#FF6900] text-[#FF6900] bg-orange-50/40 shadow-2xs"
                                          : "border border-transparent hover:border-[#FF6900] text-slate-500 hover:text-[#FF6900] hover:bg-orange-50/20",
                                      ),
                                      title: l ? "خيارات المستند" : "Options",
                                      children: jsx(EllipsisVertical, {
                                        size: 14,
                                      }),
                                    }),
                                  }),
                                (X.select || le.length > 0) &&
                                  jsx("td", {
                                    className:
                                      "w-[36px] min-w-[36px] max-w-[36px] text-center p-1 border-e border-gray-200",
                                    onClick: (Fe) => Fe.stopPropagation(),
                                    children: jsx("input", {
                                      type: "checkbox",
                                      checked: We,
                                      onChange: () => we(J.id),
                                      className:
                                        "w-3.5 h-3.5 accent-[#FF6900] cursor-pointer rounded",
                                    }),
                                  }),
                                X.documentId &&
                                  jsx("td", {
                                    className:
                                      "px-3 py-2 text-center font-mono font-black text-[#FF6900] border-e border-gray-100",
                                    children: J.id,
                                  }),
                                X.date &&
                                  jsx("td", {
                                    className:
                                      "px-3 py-2 text-center font-mono text-slate-700 border-e border-gray-100",
                                    children: J.date,
                                  }),
                                X.username &&
                                  jsx("td", {
                                    className:
                                      "px-3 py-2 text-slate-800 font-bold border-e border-gray-100",
                                    children: J.username,
                                  }),
                                X.type &&
                                  jsx("td", {
                                    className:
                                      "px-3 py-2 text-center font-bold text-slate-700 border-e border-gray-100",
                                    children:
                                      J.type === "bulk"
                                        ? l
                                          ? "تعديل مجمع"
                                          : "Bulk Adjustment"
                                        : l
                                          ? "تعديل فردي"
                                          : "Single Item",
                                  }),
                                X.adjustmentValue &&
                                  jsx("td", {
                                    className:
                                      "px-3 py-2 text-center font-mono font-black border-e border-gray-100",
                                    children: jsxs("span", {
                                      className:
                                        J.adjustmentType === "decrease"
                                          ? "text-rose-600"
                                          : "text-emerald-600",
                                      children: [
                                        J.adjustmentType === "decrease"
                                          ? "-"
                                          : "+",
                                        J.adjustmentValue,
                                        J.adjustmentMethod === "percentage"
                                          ? "%"
                                          : l
                                            ? " ج.م"
                                            : " EGP",
                                      ],
                                    }),
                                  }),
                                X.itemsCount &&
                                  jsxs("td", {
                                    className:
                                      "px-3 py-2 text-center font-mono font-bold text-slate-800 border-e border-gray-100",
                                    children: [
                                      J.itemsCount,
                                      " ",
                                      l ? "صنف" : "items",
                                    ],
                                  }),
                                X.notes &&
                                  jsx("td", {
                                    className:
                                      "px-3 py-2 text-slate-600 max-w-[240px] truncate",
                                    title: J.notes,
                                    children: J.notes || "--",
                                  }),
                              ],
                            },
                            J.id,
                          );
                        }),
                        Ne.length === 0 &&
                          jsx("tr", {
                            children: jsx("td", {
                              colSpan: 10,
                              className:
                                "p-8 text-center text-slate-400 font-bold bg-white",
                              children: l
                                ? "لا توجد مستندات تعديل أسعار مطابقة للبحث"
                                : "No matching price modification records found",
                            }),
                          }),
                      ],
                    }),
                  ],
                }),
              })
            : jsxs("div", {
                className:
                  "p-3 sm:p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 bg-slate-50/50",
                children: [
                  Ne.map((J) => {
                    const ve = le.includes(J.id);
                    return jsxs(
                      "div",
                      {
                        onClick: () => we(J.id),
                        className: cn(
                          "bg-white border rounded-[8px] p-3.5 shadow-2xs hover:shadow-md transition-all relative select-none cursor-pointer flex flex-col justify-between",
                          ve
                            ? "border-[#FF6900] bg-orange-50/30 ring-1 ring-[#FF6900]/30"
                            : "border-gray-300 hover:border-orange-300",
                        ),
                        children: [
                          jsxs("div", {
                            className:
                              "flex items-center justify-between pb-2 mb-2 border-b border-gray-100",
                            children: [
                              jsxs("div", {
                                className: "flex items-center gap-2",
                                children: [
                                  jsx("div", {
                                    className:
                                      "w-6 h-6 rounded-[4px] bg-orange-100/70 text-[#FF6900] flex items-center justify-center font-mono font-black text-[11px]",
                                    children: jsx(Hash, { size: 13 }),
                                  }),
                                  jsx("span", {
                                    className:
                                      "font-mono font-black text-xs text-[#FF6900]",
                                    children: J.id,
                                  }),
                                  jsx("span", {
                                    className:
                                      "text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-[3px]",
                                    children:
                                      J.type === "bulk"
                                        ? l
                                          ? "مجمع"
                                          : "Bulk"
                                        : l
                                          ? "فردي"
                                          : "Single",
                                  }),
                                ],
                              }),
                              jsx("div", {
                                className: "relative",
                                onClick: (We) => We.stopPropagation(),
                                children: jsx("button", {
                                  type: "button",
                                  onClick: (We) => {
                                    if ((We.stopPropagation(), x === J.id))
                                      (j(null), y(null));
                                    else {
                                      const Fe =
                                          We.currentTarget.getBoundingClientRect(),
                                        Se = t === "ar";
                                      (j(J.id),
                                        y({
                                          top: Fe.bottom + 4,
                                          left: Se
                                            ? undefined
                                            : Math.max(
                                                10,
                                                Math.min(
                                                  Fe.left,
                                                  window.innerWidth - 190,
                                                ),
                                              ),
                                          right: Se
                                            ? Math.max(
                                                10,
                                                Math.min(
                                                  window.innerWidth - Fe.right,
                                                  window.innerWidth - 190,
                                                ),
                                              )
                                            : undefined,
                                        }));
                                    }
                                  },
                                  className: cn(
                                    "w-[28px] h-[28px] rounded-[4px] flex items-center justify-center transition-all cursor-pointer",
                                    x === J.id
                                      ? "border border-[#FF6900] text-[#FF6900] bg-orange-50/40"
                                      : "border border-transparent text-slate-500 hover:text-[#FF6900] hover:border-[#FF6900]",
                                  ),
                                  children: jsx(EllipsisVertical, { size: 15 }),
                                }),
                              }),
                            ],
                          }),
                          jsxs("div", {
                            className: "space-y-2 text-xs",
                            children: [
                              jsxs("div", {
                                className:
                                  "flex items-center justify-between text-slate-700",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-400 font-medium",
                                    children: l ? "المستخدم:" : "User:",
                                  }),
                                  jsx("span", {
                                    className: "font-bold text-[#0a1945]",
                                    children: J.username,
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className:
                                  "flex items-center justify-between text-slate-700",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-400 font-medium",
                                    children: l ? "التاريخ:" : "Date:",
                                  }),
                                  jsx("span", {
                                    className:
                                      "font-mono text-slate-700 font-bold",
                                    children: J.date,
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className:
                                  "grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-[6px] border border-gray-200 text-center my-2",
                                children: [
                                  jsxs("div", {
                                    children: [
                                      jsx("span", {
                                        className:
                                          "text-slate-400 block text-[9.5px] font-bold",
                                        children: l ? "عدد الأصناف" : "Items",
                                      }),
                                      jsx("span", {
                                        className:
                                          "font-mono text-slate-800 text-xs font-black",
                                        children: J.itemsCount,
                                      }),
                                    ],
                                  }),
                                  jsxs("div", {
                                    className:
                                      "border-r rtl:border-r ltr:border-l border-gray-200",
                                    children: [
                                      jsx("span", {
                                        className:
                                          "text-slate-400 block text-[9.5px] font-bold",
                                        children: l ? "قيمة التعديل" : "Value",
                                      }),
                                      jsxs("span", {
                                        className: cn(
                                          "font-mono text-xs font-black",
                                          J.adjustmentType === "decrease"
                                            ? "text-rose-600"
                                            : "text-emerald-600",
                                        ),
                                        children: [
                                          J.adjustmentType === "decrease"
                                            ? "-"
                                            : "+",
                                          J.adjustmentValue,
                                          J.adjustmentMethod === "percentage"
                                            ? "%"
                                            : l
                                              ? " ج.م"
                                              : " EGP",
                                        ],
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                              J.notes &&
                                jsxs("div", {
                                  className:
                                    "text-[11px] text-slate-500 truncate pt-1 border-t border-gray-100",
                                  children: [
                                    jsx("span", {
                                      className: "text-slate-400",
                                      children: l ? "ملاحظات: " : "Notes: ",
                                    }),
                                    jsx("span", { children: J.notes }),
                                  ],
                                }),
                            ],
                          }),
                        ],
                      },
                      J.id,
                    );
                  }),
                  Ne.length === 0 &&
                    jsx("div", {
                      className:
                        "col-span-full p-8 text-center text-slate-400 font-bold bg-white rounded-[8px] border border-dashed border-gray-300",
                      children: l
                        ? "لا توجد مستندات تعديل أسعار مطابقة"
                        : "No matching records found",
                    }),
                ],
              }),
          x &&
            u &&
            (() => {
              const J = G.find((ve) => ve.id === x);
              return J
                ? jsxs(Fragment, {
                    children: [
                      jsx("div", {
                        className: "fixed inset-0 z-[9998]",
                        onClick: () => {
                          (j(null), y(null));
                        },
                      }),
                      jsxs("div", {
                        style: {
                          position: "fixed",
                          top: `${u.top}px`,
                          left: u.left !== undefined ? `${u.left}px` : "auto",
                          right:
                            u.right !== undefined ? `${u.right}px` : "auto",
                        },
                        className:
                          "w-48 bg-white border border-gray-200 rounded-[8px] shadow-2xl py-1 z-[9999] animate-in fade-in zoom-in-95 duration-100 text-start font-sans",
                        onClick: (ve) => ve.stopPropagation(),
                        children: [
                          jsxs("button", {
                            type: "button",
                            onClick: () => {
                              (j(null), y(null), se(J));
                            },
                            className:
                              "w-full px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-[#FF6900] flex items-center gap-2 cursor-pointer font-bold transition-colors",
                            children: [
                              jsx(Eye, {
                                size: 13,
                                className: "text-slate-500",
                              }),
                              jsx("span", {
                                children: l
                                  ? "عرض تفاصيل المستند"
                                  : "View Details",
                              }),
                            ],
                          }),
                          jsxs("button", {
                            type: "button",
                            onClick: () => {
                              (j(null),
                                y(null),
                                p(
                                  l
                                    ? "جاري تحويل الأصناف لطباعة الباركود..."
                                    : "Transferring to Barcode Printing...",
                                ),
                                n("barcode-printing"));
                            },
                            className:
                              "w-full px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-emerald-600 flex items-center gap-2 cursor-pointer font-bold transition-colors",
                            children: [
                              jsx(Printer, {
                                size: 13,
                                className: "text-emerald-500",
                              }),
                              jsx("span", {
                                children: l
                                  ? "طباعة باركود الأصناف"
                                  : "Print Barcodes",
                              }),
                            ],
                          }),
                          jsxs("button", {
                            type: "button",
                            onClick: () => {
                              (j(null),
                                y(null),
                                J.type === "bulk" ? M(true) : w(true));
                            },
                            className:
                              "w-full px-3 py-2 text-xs text-slate-700 hover:bg-slate-50 hover:text-blue-600 flex items-center gap-2 cursor-pointer font-bold transition-colors",
                            children: [
                              jsx(Pen, {
                                size: 13,
                                className: "text-blue-500",
                              }),
                              jsx("span", {
                                children: l ? "تعديل المستند" : "Edit Document",
                              }),
                            ],
                          }),
                          jsx("div", {
                            className: "border-t border-gray-100 my-0.5",
                          }),
                          jsxs("button", {
                            type: "button",
                            onClick: () => {
                              (j(null), y(null), Q(J.id));
                            },
                            className:
                              "w-full px-3 py-2 text-xs text-red-600 hover:bg-rose-50 flex items-center gap-2 cursor-pointer font-bold transition-colors",
                            children: [
                              jsx(Trash2, {
                                size: 13,
                                className: "text-red-500",
                              }),
                              jsx("span", {
                                children: l ? "حذف المستند" : "Delete Document",
                              }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  })
                : null;
            })(),
          jsxs("div", {
            className:
              "px-4 py-2 border-t border-gray-200 flex flex-col md:flex-row items-center justify-between gap-4 text-xs bg-slate-50/60 rounded-b-[8px] text-slate-600",
            children: [
              jsxs("div", {
                className:
                  "flex items-center gap-2 font-bold w-full md:w-1/3 justify-center md:justify-start",
                children: [
                  jsxs("select", {
                    value: V,
                    onChange: (J) => {
                      (te(Number(J.target.value)), fe(1));
                    },
                    className:
                      "bg-white border border-gray-300 rounded-[5px] text-xs font-bold outline-none cursor-pointer w-[46px] h-[28px] text-center px-1 focus:border-[#FF6900]",
                    children: [
                      jsx("option", { value: "5", children: "5" }),
                      jsx("option", { value: "10", children: "10" }),
                      jsx("option", { value: "15", children: "15" }),
                      jsx("option", { value: "20", children: "20" }),
                      jsx("option", { value: "50", children: "50" }),
                      jsx("option", { value: "100", children: "100" }),
                    ],
                  }),
                  jsx("span", { children: l ? "لكل صفحة" : "per page" }),
                ],
              }),
              jsxs("div", {
                className:
                  "flex items-center gap-1 select-none w-full md:w-1/3 justify-center",
                children: [
                  jsx("button", {
                    disabled: L === 1,
                    onClick: () => fe((J) => Math.max(1, J - 1)),
                    className:
                      "p-1.5 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-[5px] bg-white text-slate-600 hover:border-orange-400 hover:text-[#FF6900] transition cursor-pointer",
                    children: l
                      ? jsx(ChevronRight, { size: 13, strokeWidth: 2.5 })
                      : jsx(ChevronLeft, { size: 13, strokeWidth: 2.5 }),
                  }),
                  jsx("div", {
                    className: "flex items-center gap-1",
                    children: Array.from({ length: pe }, (J, ve) => ve + 1).map(
                      (J) =>
                        J === 1 || J === pe || Math.abs(J - L) <= 1
                          ? jsx(
                              "button",
                              {
                                onClick: () => fe(J),
                                className: cn(
                                  "w-7 h-7 flex items-center justify-center rounded-[5px] font-black transition cursor-pointer font-mono text-[11px]",
                                  L === J
                                    ? "bg-[#0a1945] text-white shadow-2xs border border-[#0a1945]"
                                    : "bg-white text-slate-700 border border-gray-300 hover:border-orange-400 hover:text-[#FF6900]",
                                ),
                                children: J,
                              },
                              J,
                            )
                          : Math.abs(J - L) === 2
                            ? jsx(
                                "span",
                                {
                                  className: "px-1 text-slate-400 font-mono",
                                  children: "...",
                                },
                                J,
                              )
                            : null,
                    ),
                  }),
                  jsx("button", {
                    disabled: L === pe,
                    onClick: () => fe((J) => Math.min(pe, J + 1)),
                    className:
                      "p-1.5 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-[5px] bg-white text-slate-600 hover:border-orange-400 hover:text-[#FF6900] transition cursor-pointer",
                    children: l
                      ? jsx(ChevronLeft, { size: 13, strokeWidth: 2.5 })
                      : jsx(ChevronRight, { size: 13, strokeWidth: 2.5 }),
                  }),
                ],
              }),
              jsx("div", {
                className:
                  "flex items-center gap-1.5 font-bold w-full md:w-1/3 justify-center md:justify-end",
                children: l
                  ? jsxs(Fragment, {
                      children: [
                        jsx("span", { children: "عرض" }),
                        jsx("span", {
                          className:
                            "font-mono font-black bg-slate-200/50 border border-gray-300 px-2 py-0.5 rounded text-[#0a1945]",
                          children: Ne.length,
                        }),
                        jsx("span", { children: "من أصل" }),
                        jsx("span", {
                          className:
                            "font-mono font-black bg-orange-100/50 border border-orange-200 px-2 py-0.5 rounded text-[#f06424]",
                          children: be.length,
                        }),
                      ],
                    })
                  : jsxs(Fragment, {
                      children: [
                        jsx("span", { children: "Showing" }),
                        jsx("span", {
                          className:
                            "font-mono font-black bg-slate-200/50 border border-gray-300 px-2 py-0.5 rounded text-[#0a1945]",
                          children: Ne.length,
                        }),
                        jsx("span", { children: "of" }),
                        jsx("span", {
                          className:
                            "font-mono font-black bg-orange-100/50 border border-orange-200 px-2 py-0.5 rounded text-[#f06424]",
                          children: be.length,
                        }),
                      ],
                    }),
              }),
            ],
          }),
        ],
      }),
      jsx(AnimatePresence, {
        children:
          T &&
          jsx("div", {
            className:
              "fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4",
            children: jsxs(motion.div, {
              initial: { opacity: 0, scale: 0.95 },
              animate: { opacity: 1, scale: 1 },
              exit: { opacity: 0, scale: 0.95 },
              className:
                "bg-white rounded-[12px] shadow-2xl border border-gray-200 w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh]",
              children: [
                jsxs("div", {
                  className:
                    "bg-[#FF6900] text-white px-4 py-3 flex items-center justify-between rounded-t-[12px] h-[48px] sm:h-[56px]",
                  children: [
                    jsxs("div", {
                      className: "flex items-center gap-2",
                      children: [
                        jsx(DollarSign, { size: 20, className: "text-white" }),
                        jsx("span", {
                          className: "font-black text-sm sm:text-base",
                          children: l
                            ? `تفاصيل مستند: ${T.id}`
                            : `Document Details: ${T.id}`,
                        }),
                      ],
                    }),
                    jsx("button", {
                      onClick: () => se(null),
                      className:
                        "w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white cursor-pointer",
                      children: jsx(XIcon, { size: 16 }),
                    }),
                  ],
                }),
                jsxs("div", {
                  className:
                    "p-4 overflow-y-auto space-y-3.5 text-xs text-slate-700",
                  children: [
                    jsxs("div", {
                      className: "grid grid-cols-2 gap-3",
                      children: [
                        jsxs("div", {
                          className:
                            "bg-slate-50 p-2.5 rounded-[5px] border border-gray-300",
                          children: [
                            jsx("span", {
                              className:
                                "text-slate-400 block text-[9.5px] font-bold",
                              children: l ? "رقم المستند:" : "Doc ID:",
                            }),
                            jsx("span", {
                              className:
                                "text-xs font-black text-[#FF6900] block mt-0.5",
                              children: T.id,
                            }),
                          ],
                        }),
                        jsxs("div", {
                          className:
                            "bg-slate-50 p-2.5 rounded-[5px] border border-gray-300",
                          children: [
                            jsx("span", {
                              className:
                                "text-slate-400 block text-[9.5px] font-bold",
                              children: l ? "التاريخ:" : "Date:",
                            }),
                            jsx("span", {
                              className:
                                "text-xs font-black text-slate-800 block mt-0.5",
                              children: T.date,
                            }),
                          ],
                        }),
                      ],
                    }),
                    jsxs("div", {
                      className: "grid grid-cols-2 gap-3",
                      children: [
                        jsxs("div", {
                          className:
                            "bg-slate-50 p-2.5 rounded-[5px] border border-gray-300",
                          children: [
                            jsx("span", {
                              className:
                                "text-slate-400 block text-[9.5px] font-bold",
                              children: l ? "المستخدم:" : "User:",
                            }),
                            jsx("span", {
                              className:
                                "text-xs font-black text-slate-800 block mt-0.5",
                              children: T.username,
                            }),
                          ],
                        }),
                        jsxs("div", {
                          className:
                            "bg-slate-50 p-2.5 rounded-[5px] border border-gray-300",
                          children: [
                            jsx("span", {
                              className:
                                "text-slate-400 block text-[9.5px] font-bold",
                              children: l ? "نوع التعديل:" : "Type:",
                            }),
                            jsx("span", {
                              className:
                                "text-xs font-black text-slate-800 block mt-0.5",
                              children:
                                T.type === "bulk"
                                  ? l
                                    ? "تعديل مجمع"
                                    : "Bulk"
                                  : l
                                    ? "تعديل فردي"
                                    : "Single",
                            }),
                          ],
                        }),
                      ],
                    }),
                    jsxs("div", {
                      className: "grid grid-cols-2 gap-3",
                      children: [
                        jsxs("div", {
                          className:
                            "bg-slate-50 p-2.5 rounded-[5px] border border-gray-300",
                          children: [
                            jsx("span", {
                              className:
                                "text-slate-400 block text-[9.5px] font-bold",
                              children: l ? "قيمة التعديل:" : "Adjustment:",
                            }),
                            jsxs("span", {
                              className: cn(
                                "text-xs font-black block mt-0.5",
                                T.adjustmentType === "decrease"
                                  ? "text-rose-600"
                                  : "text-emerald-600",
                              ),
                              children: [
                                T.adjustmentType === "decrease" ? "-" : "+",
                                T.adjustmentValue,
                                T.adjustmentMethod === "percentage"
                                  ? "%"
                                  : l
                                    ? " ج.م"
                                    : " EGP",
                              ],
                            }),
                          ],
                        }),
                        jsxs("div", {
                          className:
                            "bg-slate-50 p-2.5 rounded-[5px] border border-gray-300",
                          children: [
                            jsx("span", {
                              className:
                                "text-slate-400 block text-[9.5px] font-bold",
                              children: l
                                ? "عدد الأصناف المعدلة:"
                                : "Modified Items:",
                            }),
                            jsxs("span", {
                              className:
                                "text-xs font-black text-slate-800 block mt-0.5 font-mono",
                              children: [
                                T.itemsCount,
                                " ",
                                l ? "صنف" : "items",
                              ],
                            }),
                          ],
                        }),
                      ],
                    }),
                    T.notes &&
                      jsxs("div", {
                        className:
                          "bg-slate-50 p-3 rounded-[5px] border border-gray-300",
                        children: [
                          jsx("span", {
                            className:
                              "text-slate-400 block text-[9.5px] font-bold mb-1",
                            children: l ? "ملاحظات وبيان التعديل:" : "Notes:",
                          }),
                          jsx("p", {
                            className: "font-bold text-slate-800",
                            children: T.notes,
                          }),
                        ],
                      }),
                  ],
                }),
                jsxs("div", {
                  className:
                    "bg-slate-50 p-3 border-t border-gray-200 flex items-center justify-between",
                  children: [
                    jsxs("button", {
                      onClick: () => {
                        (se(null),
                          p(
                            l
                              ? "جاري فتح شاشة طباعة الباركود"
                              : "Opening barcode printing",
                          ),
                          n("barcode-printing"));
                      },
                      className:
                        "px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-[5px] font-bold text-xs flex items-center gap-1.5 cursor-pointer",
                      children: [
                        jsx(Printer, { size: 14 }),
                        jsx("span", {
                          children: l ? "طباعة باركود" : "Print Barcodes",
                        }),
                      ],
                    }),
                    jsx("button", {
                      onClick: () => se(null),
                      className:
                        "px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-[5px] font-bold text-xs cursor-pointer",
                      children: l ? "إغلاق ورجوع" : "Close",
                    }),
                  ],
                }),
              ],
            }),
          }),
      }),
      g &&
        jsx(PriceModificationCreateCanvas, {
          lang: t,
          products: a,
          onClose: () => w(false),
          onSave: (J) => {
            void applyPriceAdjustment(mapCanvasLinesToPayload(J, false))
              .then(() => reloadPriceDocs())
              .then(() => {
                w(false);
                p(l ? "تم حفظ تعديل الأسعار بنجاح!" : "Price modification saved successfully!");
              })
              .catch((e) => {
                console.error(e);
                p(e?.message || String(e));
              });
          },
          onSaveAndPrint: (J) => {
            void applyPriceAdjustment(mapCanvasLinesToPayload(J, false))
              .then(() => reloadPriceDocs())
              .then(() => {
                w(false);
                p(l ? "تم حفظ التعديل والانتقال لطباعة الباركود" : "Saved and transitioning to barcode printing");
                n("barcode-printing");
              })
              .catch((e) => {
                console.error(e);
                p(e?.message || String(e));
              });
          },
        }),
      k &&
        jsx(BulkPriceModificationPopup, {
          lang: t,
          products: a,
          onClose: () => M(false),
          onReview: (J) => {
            (c(J), M(false));
          },
        }),
      F &&
        jsx(BulkPriceModificationCanvas, {
          lang: t,
          products: a,
          settings: F,
          onClose: () => c(null),
          onSave: (J) => {
            void applyPriceAdjustment(mapCanvasLinesToPayload(J, true, F))
              .then(() => reloadPriceDocs())
              .then(() => {
                c(null);
                p(l ? "تم حفظ التعديل المجمع للأسعار بنجاح!" : "Bulk price modifications saved successfully!");
              })
              .catch((e) => {
                console.error(e);
                p(e?.message || String(e));
              });
          },
          onSaveAndPrint: (J) => {
            void applyPriceAdjustment(mapCanvasLinesToPayload(J, true, F))
              .then(() => reloadPriceDocs())
              .then(() => {
                c(null);
                p(l ? "تم حفظ التعديل والانتقال لطباعة الباركود" : "Saved and transitioning to barcode printing");
                n("barcode-printing");
              })
              .catch((e) => {
                console.error(e);
                p(e?.message || String(e));
              });
          },
        }),
    ],
  });
}

export default PriceModificationTab;
