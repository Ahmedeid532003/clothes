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

import ProductOfferCreateCanvas from "./ProductOfferCreateCanvas";
import {
  applyStoreOfferNotice,
  fetchStoreOfferNotices,
} from "@/lib/api/inventory";
import { whenCanvasAuthReady } from "@/lib/canvas/waitAuth";
import BulkProductOfferPopup from "./BulkProductOfferPopup";
import BulkProductOfferCanvas from "./BulkProductOfferCanvas";

export function ProductOffersTab({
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
    [he, v] = React.useState("documentId"),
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
    reloadOffers = React.useCallback(async () => {
      try {
        const data = await fetchStoreOfferNotices();
        const rows = (Array.isArray(data) ? data : []).map((row) => ({
          id: row.code || row.id,
          date: (row.notice_date || row.offer_starts_at || "").slice(0, 10),
          username: row.user_name || "—",
          type: row.is_bulk ? "bulk" : "single",
          adjustmentType: "decrease",
          adjustmentMethod: (row.mode || "percent") === "percent" ? "percentage" : "value",
          adjustmentValue: Number(row.value ?? row.total_value) || 0,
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
      void reloadOffers();
    });
    return stop;
  }, [reloadOffers]);
  const mapOfferPayload = (lines, meta, isBulk, settings) => {
    const first = lines?.[0] || {};
    const mode =
      (settings?.calcMethod || first.calcMethod || "percentage") === "percentage"
        ? "percent"
        : "amount";
    const value = Number(settings?.modValue ?? first.modValue ?? 0) || 0;
    const product_ids = (lines || [])
      .map((ln) => String(ln.productId || ln.id || ""))
      .filter(Boolean);
    return {
      default_mode: mode,
      default_value: String(value),
      default_enabled: true,
      view_mode: "all",
      offer_starts_at: new Date().toISOString().slice(0, 10),
      offer_ends_at: meta?.isPermanent ? null : meta?.endDate || null,
      product_ids,
      is_bulk: !!isBulk,
      notes: isBulk
        ? l
          ? "عرض مجمع على مجموعة أصناف محددة"
          : "Bulk product offer"
        : l
          ? "عرض خاص على أصناف مختارة"
          : "Special offer on items",
      lines: product_ids.map((product_id) => ({
        product_id,
        mode,
        value: String(value),
        enabled: true,
      })),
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
          let We = J[he === "documentId" ? "id" : he] ?? "",
            Fe = ve[he === "documentId" ? "id" : he] ?? "";
          return typeof We == "number" && typeof Fe == "number"
            ? S === "asc"
              ? We - Fe
              : Fe - We
            : S === "asc"
              ? String(We).localeCompare(String(Fe), "ar")
              : String(Fe).localeCompare(String(We), "ar");
        }),
      [be, he, S],
    ),
    pe = Math.ceil(me.length / V) || 1,
    L = Math.min(D, pe),
    A = (L - 1) * V,
    Ne = me.slice(A, A + V),
    Ae = [
      { key: "documentId", labelAr: "رقم العرض", labelEn: "Offer No." },
      { key: "date", labelAr: "تاريخ العرض", labelEn: "Offer Date" },
      { key: "username", labelAr: "المستخدم", labelEn: "User" },
      { key: "type", labelAr: "نوع العرض", labelEn: "Offer Type" },
      { key: "adjustmentValue", labelAr: "قيمة العرض", labelEn: "Offer Value" },
      { key: "itemsCount", labelAr: "عدد الأصناف", labelEn: "Items Count" },
      { key: "notes", labelAr: "ملاحظات / البيان", labelEn: "Notes / Details" },
    ],
    O = (J) => {
      he === J ? E(S === "asc" ? "desc" : "asc") : (v(J), E("asc"));
    },
    ie = (J) =>
      he === J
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
          ? "هل أنت متأكد من حذف مستند العرض هذا؟"
          : "Are you sure you want to delete this offer document?",
      ) &&
        (Pe((ve) => ve.filter((We) => We.id !== J)),
        b((ve) => ve.filter((We) => We !== J)),
        p(
          l ? "تم حذف مستند العرض بنجاح" : "Offer record deleted successfully",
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
                    jsx(Tag, { className: "w-5 h-5 text-[#FF6900] shrink-0" }),
                    jsx("span", {
                      className: "truncate",
                      children: l
                        ? "انشاء عروض على الاصناف"
                        : "Create Product Offers",
                    }),
                  ],
                }),
                jsx("p", {
                  className: "text-[10px] sm:text-xs text-slate-500 truncate",
                  children: l
                    ? "انشاء عروض على الاصناف لمدد محدده سواء على صنف او مجموعه اصناف"
                    : "Create item offers for specific durations on individual or bulk products",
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
                  title: l ? "انشاء عرض جديد" : "Create New Offer",
                  children: [
                    jsx(Plus, { size: 13, className: "shrink-0 stroke-[3]" }),
                    jsx("span", {
                      className: "hidden sm:inline whitespace-nowrap",
                      children: l ? "انشاء عرض جديد" : "New Offer",
                    }),
                  ],
                }),
                jsxs("button", {
                  type: "button",
                  onClick: () => M(true),
                  className:
                    "w-[70px] sm:w-[155px] h-[26px] sm:h-[28px] px-2 text-[10px] sm:text-[11px] font-black text-white bg-[#0a1945] hover:bg-[#15275a] rounded-[5px] shadow-xs cursor-pointer flex items-center justify-center gap-1.5 transition-all outline-none active:scale-95",
                  title: l ? "انشاء عرض مجمع" : "Create Bulk Offer",
                  children: [
                    jsx(Plus, { size: 13, className: "shrink-0 stroke-[2.5]" }),
                    jsx("span", {
                      className: "hidden sm:inline whitespace-nowrap",
                      children: l ? "انشاء عرض مجمع" : "Bulk Offer",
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
                    title: l ? "سجل عروض المنتجات" : "Product Offers Registry",
                    data: be.map((J, ve) => ({
                      "#": ve + 1,
                      [l ? "رقم العرض" : "Offer No"]: J.id,
                      [l ? "تاريخ العرض" : "Date"]: J.date,
                      [l ? "المستخدم" : "User"]: J.username,
                      [l ? "نوع العرض" : "Offer Type"]:
                        J.type === "bulk"
                          ? l
                            ? "مجمع"
                            : "Bulk"
                          : l
                            ? "فردي"
                            : "Single",
                      [l ? "قيمة العرض" : "Offer Value"]:
                        `${J.adjustmentValue}${J.adjustmentMethod === "percentage" ? "%" : l ? " ج.م" : " EGP"}`,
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
                          ? "تم نسخ بيانات عروض المنتجات"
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
                          ? "بحث برقم العرض أو المستخدم..."
                          : "Search offer or user...",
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
                    title: l ? "سجل عروض المنتجات" : "Product Offers Registry",
                    data: be.map((J, ve) => ({
                      "#": ve + 1,
                      [l ? "رقم العرض" : "Offer No"]: J.id,
                      [l ? "تاريخ العرض" : "Date"]: J.date,
                      [l ? "المستخدم" : "User"]: J.username,
                      [l ? "نوع العرض" : "Offer Type"]:
                        J.type === "bulk"
                          ? l
                            ? "مجمع"
                            : "Bulk"
                          : l
                            ? "فردي"
                            : "Single",
                      [l ? "قيمة العرض" : "Offer Value"]: J.adjustmentValue,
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
                          ? "بحث في عروض المنتجات..."
                          : "Search offers...",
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
            title: l ? "شاشة تخصيص أعمدة العروض" : "Customize Columns",
            subtitle: l ? "عروض على المنتجات" : "Product Offers",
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
                                  ? "ترتيب حسب رقم العرض"
                                  : "Sort by Offer No",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1.5",
                                  children: [
                                    jsx("span", {
                                      children: l ? "رقم العرض" : "Offer No",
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
                                title: l
                                  ? "ترتيب حسب تاريخ العرض"
                                  : "Sort by Date",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1.5",
                                  children: [
                                    jsx("span", {
                                      children: l ? "تاريخ العرض" : "Date",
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
                                  ? "ترتيب حسب نوع العرض"
                                  : "Sort by Offer Type",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1.5",
                                  children: [
                                    jsx("span", {
                                      children: l ? "نوع العرض" : "Offer Type",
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
                                  ? "ترتيب حسب قيمة العرض"
                                  : "Sort by Offer Value",
                                children: jsxs("div", {
                                  className:
                                    "flex items-center justify-center gap-1.5",
                                  children: [
                                    jsx("span", {
                                      children: l
                                        ? "قيمة العرض"
                                        : "Offer Value",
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
                                      title: l ? "خيارات العرض" : "Options",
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
                                      "px-3 py-2 text-center text-slate-800 font-semibold border-e border-gray-100",
                                    children:
                                      J.type === "bulk"
                                        ? l
                                          ? "عرض مجمع"
                                          : "Bulk Offer"
                                        : l
                                          ? "عرض فردي"
                                          : "Single Offer",
                                  }),
                                X.adjustmentValue &&
                                  jsx("td", {
                                    className:
                                      "px-3 py-2 text-center font-mono font-bold text-slate-800 border-e border-gray-100",
                                    children: jsxs("span", {
                                      className: "text-[#FF6900] font-black",
                                      children: [
                                        J.adjustmentValue,
                                        " ",
                                        J.adjustmentMethod === "percentage"
                                          ? "%"
                                          : l
                                            ? "ج.م"
                                            : "EGP",
                                      ],
                                    }),
                                  }),
                                X.itemsCount &&
                                  jsx("td", {
                                    className:
                                      "px-3 py-2 text-center font-mono font-bold text-slate-700 border-e border-gray-100",
                                    children: J.itemsCount,
                                  }),
                                X.notes &&
                                  jsx("td", {
                                    className:
                                      "px-3 py-2 text-slate-600 truncate max-w-xs font-medium",
                                    children: J.notes || "—",
                                  }),
                              ],
                            },
                            J.id,
                          );
                        }),
                        Ne.length === 0 &&
                          jsx("tr", {
                            children: jsx("td", {
                              colSpan: 9,
                              className:
                                "py-12 text-center text-slate-400 font-bold",
                              children: l
                                ? "لا توجد عروض تطابق معايير البحث"
                                : "No offer records found",
                            }),
                          }),
                      ],
                    }),
                  ],
                }),
              })
            : jsx("div", {
                className: "p-3 bg-slate-50/50 min-h-[350px]",
                children: jsxs("div", {
                  className:
                    "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3",
                  children: [
                    Ne.map((J) => {
                      const ve = le.includes(J.id);
                      return jsxs(
                        "div",
                        {
                          onClick: () => we(J.id),
                          className: cn(
                            "bg-white rounded-xl border p-3.5 transition-all shadow-xs relative cursor-pointer select-none",
                            ve
                              ? "border-[#FF6900] ring-1 ring-[#FF6900]/30 bg-orange-50/20"
                              : "border-gray-200 hover:border-gray-300 hover:shadow-md",
                          ),
                          children: [
                            jsxs("div", {
                              className:
                                "flex items-center justify-between pb-2 mb-2 border-b border-gray-100",
                              children: [
                                jsxs("div", {
                                  className: "flex items-center gap-2",
                                  children: [
                                    jsx("input", {
                                      type: "checkbox",
                                      checked: ve,
                                      onChange: () => we(J.id),
                                      onClick: (We) => We.stopPropagation(),
                                      className:
                                        "w-4 h-4 accent-[#FF6900] rounded cursor-pointer",
                                    }),
                                    jsx("span", {
                                      className:
                                        "font-mono font-black text-[#FF6900] text-xs",
                                      children: J.id,
                                    }),
                                  ],
                                }),
                                jsx("button", {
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
                                    "w-7 h-7 rounded-[4px] flex items-center justify-center transition cursor-pointer",
                                    x === J.id
                                      ? "bg-orange-100 text-[#FF6900]"
                                      : "hover:bg-slate-100 text-slate-500",
                                  ),
                                  title: l ? "خيارات العرض" : "Options",
                                  children: jsx(EllipsisVertical, { size: 16 }),
                                }),
                              ],
                            }),
                            jsxs("div", {
                              className: "grid grid-cols-2 gap-2 text-xs",
                              children: [
                                jsxs("div", {
                                  children: [
                                    jsx("span", {
                                      className:
                                        "text-[10px] text-slate-400 block font-bold",
                                      children: l ? "تاريخ العرض" : "Date",
                                    }),
                                    jsx("span", {
                                      className:
                                        "font-mono font-bold text-slate-700",
                                      children: J.date,
                                    }),
                                  ],
                                }),
                                jsxs("div", {
                                  children: [
                                    jsx("span", {
                                      className:
                                        "text-[10px] text-slate-400 block font-bold",
                                      children: l ? "نوع العرض" : "Offer Type",
                                    }),
                                    jsx("span", {
                                      className: "font-bold text-slate-800",
                                      children:
                                        J.type === "bulk"
                                          ? l
                                            ? "عرض مجمع"
                                            : "Bulk Offer"
                                          : l
                                            ? "عرض فردي"
                                            : "Single Offer",
                                    }),
                                  ],
                                }),
                                jsxs("div", {
                                  children: [
                                    jsx("span", {
                                      className:
                                        "text-[10px] text-slate-400 block font-bold",
                                      children: l
                                        ? "قيمة العرض"
                                        : "Offer Value",
                                    }),
                                    jsxs("span", {
                                      className:
                                        "font-mono font-black text-[#FF6900]",
                                      children: [
                                        J.adjustmentValue,
                                        " ",
                                        J.adjustmentMethod === "percentage"
                                          ? "%"
                                          : l
                                            ? "ج.م"
                                            : "EGP",
                                      ],
                                    }),
                                  ],
                                }),
                                jsxs("div", {
                                  children: [
                                    jsx("span", {
                                      className:
                                        "text-[10px] text-slate-400 block font-bold",
                                      children: l ? "عدد الأصناف" : "Items",
                                    }),
                                    jsx("span", {
                                      className:
                                        "font-mono font-bold text-slate-800",
                                      children: J.itemsCount,
                                    }),
                                  ],
                                }),
                              ],
                            }),
                            jsx("div", {
                              className:
                                "mt-2.5 pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] text-slate-500",
                              children: jsxs("div", {
                                className:
                                  "flex items-center gap-1 font-bold text-slate-700 truncate",
                                children: [
                                  jsx(User, {
                                    size: 12,
                                    className: "text-slate-400 shrink-0",
                                  }),
                                  jsx("span", {
                                    className: "truncate",
                                    children: J.username,
                                  }),
                                ],
                              }),
                            }),
                            J.notes &&
                              jsx("p", {
                                className:
                                  "mt-1 text-[10.5px] text-slate-500 truncate font-medium",
                                children: J.notes,
                              }),
                          ],
                        },
                        J.id,
                      );
                    }),
                    Ne.length === 0 &&
                      jsx("div", {
                        className:
                          "col-span-full py-12 text-center text-slate-400 font-bold",
                        children: l
                          ? "لا توجد عروض تطابق معايير البحث"
                          : "No offer records found",
                      }),
                  ],
                }),
              }),
          B === "table" &&
            jsx("div", {
              className: "block sm:hidden p-2.5 bg-slate-50/50",
              children: jsx("div", {
                className: "space-y-2.5",
                children: Ne.map((J) => {
                  const ve = le.includes(J.id);
                  return jsxs(
                    "div",
                    {
                      onClick: () => we(J.id),
                      className: cn(
                        "bg-white rounded-xl border p-3 transition-all shadow-xs relative cursor-pointer select-none",
                        ve
                          ? "border-[#FF6900] ring-1 ring-[#FF6900]/30 bg-orange-50/20"
                          : "border-gray-200",
                      ),
                      children: [
                        jsxs("div", {
                          className:
                            "flex items-center justify-between pb-2 mb-2 border-b border-gray-100",
                          children: [
                            jsxs("div", {
                              className: "flex items-center gap-2",
                              children: [
                                jsx("input", {
                                  type: "checkbox",
                                  checked: ve,
                                  onChange: () => we(J.id),
                                  onClick: (We) => We.stopPropagation(),
                                  className: "w-4 h-4 accent-[#FF6900] rounded",
                                }),
                                jsx("span", {
                                  className:
                                    "font-mono font-black text-[#FF6900] text-xs",
                                  children: J.id,
                                }),
                              ],
                            }),
                            jsx("button", {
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
                              className:
                                "w-7 h-7 rounded-[4px] flex items-center justify-center hover:bg-slate-100 text-slate-500 cursor-pointer",
                              title: l ? "خيارات العرض" : "Options",
                              children: jsx(EllipsisVertical, { size: 16 }),
                            }),
                          ],
                        }),
                        jsxs("div", {
                          className: "grid grid-cols-2 gap-2 text-xs",
                          children: [
                            jsxs("div", {
                              children: [
                                jsx("span", {
                                  className:
                                    "text-[10px] text-slate-400 block font-bold",
                                  children: l ? "تاريخ العرض" : "Date",
                                }),
                                jsx("span", {
                                  className:
                                    "font-mono font-bold text-slate-700",
                                  children: J.date,
                                }),
                              ],
                            }),
                            jsxs("div", {
                              children: [
                                jsx("span", {
                                  className:
                                    "text-[10px] text-slate-400 block font-bold",
                                  children: l ? "نوع العرض" : "Offer Type",
                                }),
                                jsx("span", {
                                  className: "font-bold text-slate-800",
                                  children:
                                    J.type === "bulk"
                                      ? l
                                        ? "عرض مجمع"
                                        : "Bulk Offer"
                                      : l
                                        ? "عرض فردي"
                                        : "Single Offer",
                                }),
                              ],
                            }),
                            jsxs("div", {
                              children: [
                                jsx("span", {
                                  className:
                                    "text-[10px] text-slate-400 block font-bold",
                                  children: l ? "قيمة العرض" : "Offer Value",
                                }),
                                jsxs("span", {
                                  className:
                                    "font-mono font-black text-[#FF6900]",
                                  children: [
                                    J.adjustmentValue,
                                    " ",
                                    J.adjustmentMethod === "percentage"
                                      ? "%"
                                      : l
                                        ? "ج.م"
                                        : "EGP",
                                  ],
                                }),
                              ],
                            }),
                            jsxs("div", {
                              children: [
                                jsx("span", {
                                  className:
                                    "text-[10px] text-slate-400 block font-bold",
                                  children: l ? "عدد الأصناف" : "Items",
                                }),
                                jsx("span", {
                                  className:
                                    "font-mono font-bold text-slate-800",
                                  children: J.itemsCount,
                                }),
                              ],
                            }),
                          ],
                        }),
                        jsx("div", {
                          className:
                            "mt-2 pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] text-slate-500",
                          children: jsxs("div", {
                            className:
                              "flex items-center gap-1 font-bold text-slate-700 truncate",
                            children: [
                              jsx(User, {
                                size: 12,
                                className: "text-slate-400 shrink-0",
                              }),
                              jsx("span", {
                                className: "truncate",
                                children: J.username,
                              }),
                            ],
                          }),
                        }),
                      ],
                    },
                    J.id,
                  );
                }),
              }),
            }),
          jsxs("div", {
            className:
              "h-[48px] px-3 border-t border-gray-200 bg-white flex items-center justify-between text-xs select-none shrink-0",
            children: [
              jsxs("div", {
                className: "flex items-center gap-3",
                children: [
                  jsx("span", {
                    className: "text-slate-500 font-bold hidden sm:inline",
                    children: l
                      ? `إجمالي العروض: ${be.length}`
                      : `Total Offers: ${be.length}`,
                  }),
                  jsxs("div", {
                    className: "flex items-center gap-1.5",
                    children: [
                      jsx("span", {
                        className: "text-[11px] text-slate-400 font-bold",
                        children: l ? "عرض:" : "Show:",
                      }),
                      jsxs("select", {
                        value: V,
                        onChange: (J) => {
                          (te(Number(J.target.value)), fe(1));
                        },
                        className:
                          "bg-slate-50 border border-gray-300 text-slate-700 rounded-[4px] px-1.5 py-0.5 text-xs font-bold outline-none cursor-pointer",
                        children: [
                          jsx("option", { value: 10, children: "10" }),
                          jsx("option", { value: 20, children: "20" }),
                          jsx("option", { value: 50, children: "50" }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
              jsxs("div", {
                className: "flex items-center gap-1",
                children: [
                  jsx("button", {
                    type: "button",
                    disabled: L <= 1,
                    onClick: () => fe((J) => Math.max(1, J - 1)),
                    className:
                      "w-7 h-7 flex items-center justify-center rounded-[4px] border border-gray-200 hover:border-gray-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer bg-white",
                    children: l
                      ? jsx(ChevronRight, { size: 14 })
                      : jsx(ChevronLeft, { size: 14 }),
                  }),
                  jsxs("span", {
                    className: "px-2 font-mono font-bold text-slate-700",
                    children: [L, " / ", pe],
                  }),
                  jsx("button", {
                    type: "button",
                    disabled: L >= pe,
                    onClick: () => fe((J) => Math.min(pe, J + 1)),
                    className:
                      "w-7 h-7 flex items-center justify-center rounded-[4px] border border-gray-200 hover:border-gray-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer bg-white",
                    children: l
                      ? jsx(ChevronLeft, { size: 14 })
                      : jsx(ChevronRight, { size: 14 }),
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
      x &&
        u &&
        jsx("div", {
          className:
            "fixed z-50 bg-white border border-gray-200 rounded-[8px] shadow-xl py-1.5 w-44 font-sans animate-in fade-in zoom-in-95 duration-100",
          style: {
            top: `${u.top}px`,
            left: u.left !== undefined ? `${u.left}px` : undefined,
            right: u.right !== undefined ? `${u.right}px` : undefined,
          },
          onClick: (J) => J.stopPropagation(),
          children: (() => {
            const J = G.find((ve) => ve.id === x);
            return J
              ? jsxs(Fragment, {
                  children: [
                    jsxs("button", {
                      type: "button",
                      onClick: () => {
                        (se(J), j(null));
                      },
                      className:
                        "w-full px-3 py-1.5 text-xs text-slate-700 hover:bg-orange-50 hover:text-[#FF6900] flex items-center gap-2 cursor-pointer font-bold transition-colors",
                      children: [
                        jsx(Eye, { size: 13, className: "text-slate-400" }),
                        jsx("span", {
                          children: l
                            ? "عرض تفاصيل العرض"
                            : "View Offer Details",
                        }),
                      ],
                    }),
                    jsxs("button", {
                      type: "button",
                      onClick: () => {
                        (p(l ? "فتح شاشة تعديل العرض" : "Edit offer opened"),
                          j(null),
                          w(true));
                      },
                      className:
                        "w-full px-3 py-1.5 text-xs text-slate-700 hover:bg-orange-50 hover:text-[#FF6900] flex items-center gap-2 cursor-pointer font-bold transition-colors",
                      children: [
                        jsx(Pen, { size: 13, className: "text-slate-400" }),
                        jsx("span", {
                          children: l ? "تعديل بيانات العرض" : "Edit Offer",
                        }),
                      ],
                    }),
                    jsxs("button", {
                      type: "button",
                      onClick: () => {
                        (p(
                          l
                            ? "جاري فتح شاشة طباعة باركود العرض"
                            : "Printing offer barcodes",
                        ),
                          j(null),
                          n("barcode-printing"));
                      },
                      className:
                        "w-full px-3 py-1.5 text-xs text-slate-700 hover:bg-orange-50 hover:text-[#FF6900] flex items-center gap-2 cursor-pointer font-bold transition-colors",
                      children: [
                        jsx(Printer, { size: 13, className: "text-slate-400" }),
                        jsx("span", {
                          children: l
                            ? "طباعة باركود العرض"
                            : "Print Offer Barcodes",
                        }),
                      ],
                    }),
                    jsx("div", { className: "h-[1px] bg-gray-100 my-1" }),
                    jsxs("button", {
                      type: "button",
                      onClick: () => {
                        (Q(J.id), j(null));
                      },
                      className:
                        "w-full px-3 py-1.5 text-xs text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer font-bold transition-colors",
                      children: [
                        jsx(Trash2, { size: 13, className: "text-red-400" }),
                        jsx("span", {
                          children: l ? "حذف العرض" : "Delete Offer",
                        }),
                      ],
                    }),
                  ],
                })
              : null;
          })(),
        }),
      jsx(AnimatePresence, {
        children:
          T &&
          jsx("div", {
            className:
              "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 overflow-y-auto",
            children: jsxs(motion.div, {
              initial: { opacity: 0, scale: 0.95 },
              animate: { opacity: 1, scale: 1 },
              exit: { opacity: 0, scale: 0.95 },
              className:
                "bg-white rounded-xl shadow-2xl border border-gray-300 w-full max-w-lg overflow-hidden flex flex-col font-sans",
              dir: l ? "rtl" : "ltr",
              children: [
                jsxs("div", {
                  className:
                    "bg-[#FF6900] h-[48px] sm:h-[56px] px-4 flex items-center justify-between text-white rounded-t-[12px] select-none",
                  children: [
                    jsxs("div", {
                      className: "flex items-center gap-2",
                      children: [
                        jsx(Tag, { size: 18, className: "stroke-[2.5]" }),
                        jsx("h3", {
                          className:
                            "font-black text-sm sm:text-base tracking-wide",
                          children: l
                            ? `تفاصيل مستند العرض (${T.id})`
                            : `Offer Document Details (${T.id})`,
                        }),
                      ],
                    }),
                    jsx("button", {
                      onClick: () => se(null),
                      className:
                        "w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/15 transition cursor-pointer",
                      children: jsx(XIcon, { size: 18 }),
                    }),
                  ],
                }),
                jsxs("div", {
                  className:
                    "p-4 sm:p-5 space-y-4 max-h-[75vh] overflow-y-auto text-xs",
                  children: [
                    jsxs("div", {
                      className: "grid grid-cols-2 gap-3",
                      children: [
                        jsxs("div", {
                          className:
                            "bg-slate-50 p-2.5 rounded-[5px] border border-gray-200",
                          children: [
                            jsx("span", {
                              className:
                                "text-slate-400 block text-[10px] font-bold mb-0.5",
                              children: l ? "رقم العرض:" : "Offer No:",
                            }),
                            jsx("span", {
                              className:
                                "font-mono font-black text-[#FF6900] text-sm",
                              children: T.id,
                            }),
                          ],
                        }),
                        jsxs("div", {
                          className:
                            "bg-slate-50 p-2.5 rounded-[5px] border border-gray-200",
                          children: [
                            jsx("span", {
                              className:
                                "text-slate-400 block text-[10px] font-bold mb-0.5",
                              children: l ? "تاريخ العرض:" : "Date:",
                            }),
                            jsx("span", {
                              className: "font-mono font-bold text-slate-800",
                              children: T.date,
                            }),
                          ],
                        }),
                        jsxs("div", {
                          className:
                            "bg-slate-50 p-2.5 rounded-[5px] border border-gray-200",
                          children: [
                            jsx("span", {
                              className:
                                "text-slate-400 block text-[10px] font-bold mb-0.5",
                              children: l ? "المستخدم المسجل:" : "User:",
                            }),
                            jsx("span", {
                              className: "font-bold text-slate-800",
                              children: T.username,
                            }),
                          ],
                        }),
                        jsxs("div", {
                          className:
                            "bg-slate-50 p-2.5 rounded-[5px] border border-gray-200",
                          children: [
                            jsx("span", {
                              className:
                                "text-slate-400 block text-[10px] font-bold mb-0.5",
                              children: l ? "نوع العرض:" : "Offer Type:",
                            }),
                            jsx("span", {
                              className: "font-bold text-slate-800",
                              children:
                                T.type === "bulk"
                                  ? l
                                    ? "عرض مجمع"
                                    : "Bulk Offer"
                                  : l
                                    ? "عرض فردي"
                                    : "Single Offer",
                            }),
                          ],
                        }),
                        jsxs("div", {
                          className:
                            "bg-slate-50 p-2.5 rounded-[5px] border border-gray-200",
                          children: [
                            jsx("span", {
                              className:
                                "text-slate-400 block text-[10px] font-bold mb-0.5",
                              children: l ? "قيمة العرض:" : "Offer Value:",
                            }),
                            jsxs("span", {
                              className:
                                "font-mono font-black text-[#FF6900] text-sm",
                              children: [
                                T.adjustmentValue,
                                " ",
                                T.adjustmentMethod === "percentage"
                                  ? "%"
                                  : l
                                    ? "ج.م"
                                    : "EGP",
                              ],
                            }),
                          ],
                        }),
                        jsxs("div", {
                          className:
                            "bg-slate-50 p-2.5 rounded-[5px] border border-gray-200",
                          children: [
                            jsx("span", {
                              className:
                                "text-slate-400 block text-[10px] font-bold mb-0.5",
                              children: l
                                ? "عدد الأصناف بالعرض:"
                                : "Items Count:",
                            }),
                            jsx("span", {
                              className: "font-mono font-bold text-slate-800",
                              children: T.itemsCount,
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
                            children: l ? "ملاحظات وبيان العرض:" : "Notes:",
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
                          children: l
                            ? "طباعة باركود العرض"
                            : "Print Offer Barcodes",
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
        jsx(ProductOfferCreateCanvas, {
          lang: t,
          products: a,
          onClose: () => w(false),
          onSave: (J, ve) => {
            void applyStoreOfferNotice(mapOfferPayload(J, ve, false))
              .then(() => reloadOffers())
              .then(() => {
                w(false);
                p(l ? "تم حفظ العرض بنجاح!" : "Offer saved successfully!");
              })
              .catch((e) => {
                console.error(e);
                p(e?.message || String(e));
              });
          },
          onSaveAndPrint: (J, ve) => {
            void applyStoreOfferNotice(mapOfferPayload(J, ve, false))
              .then(() => reloadOffers())
              .then(() => {
                w(false);
                p(l ? "تم حفظ العرض والانتقال لطباعة الباركود" : "Offer saved and transitioning to barcode printing");
                n("barcode-printing");
              })
              .catch((e) => {
                console.error(e);
                p(e?.message || String(e));
              });
          },
        }),
      k &&
        jsx(BulkProductOfferPopup, {
          lang: t,
          products: a,
          onClose: () => M(false),
          onReview: (J) => {
            (c(J), M(false));
          },
        }),
      F &&
        jsx(BulkProductOfferCanvas, {
          lang: t,
          products: a,
          settings: F,
          onClose: () => c(null),
          onSave: (J, ve) => {
            void applyStoreOfferNotice(mapOfferPayload(J, ve, true, F))
              .then(() => reloadOffers())
              .then(() => {
                c(null);
                p(l ? "تم اعتماد وحفظ العرض المجمع بنجاح!" : "Bulk offer saved successfully!");
              })
              .catch((e) => {
                console.error(e);
                p(e?.message || String(e));
              });
          },
          onSaveAndPrint: (J, ve) => {
            void applyStoreOfferNotice(mapOfferPayload(J, ve, true, F))
              .then(() => reloadOffers())
              .then(() => {
                c(null);
                p(l ? "تم حفظ العرض والانتقال لطباعة الباركود" : "Offer saved and transitioning to barcode printing");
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

export default ProductOffersTab;
