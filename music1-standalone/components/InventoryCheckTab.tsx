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

import InventoryCheckCreateCanvas from "./InventoryCheckCreateCanvas";
import {
  approveStockCount,
  createStockCount,
  fetchStockCounts,
  fetchWarehouses,
} from "@/lib/api/inventory";
import { whenCanvasAuthReady } from "@/lib/canvas/waitAuth";

export function InventoryCheckTab({ lang: t, products: a }) {
  const [y1, setY1] = React.useState([]);
  const [defaultWarehouse, setDefaultWarehouse] = React.useState("");
  const reloadCounts = React.useCallback(async () => {
    try {
      const data = await fetchStockCounts();
      const rows = (Array.isArray(data) ? data : []).map((row) => ({
        id: row.code || row.id,
        _id: row.id,
        date: (row.created_at || "").slice(0, 10),
        username: row.created_by_name || "—",
        diffValue: Number(row.total_variance_value || 0),
        status: row.status === "approved" ? "settled" : "pending",
      }));
      setY1(rows);
    } catch (e) {
      console.error(e);
    }
  }, []);
  React.useEffect(() => {
    const stop = whenCanvasAuthReady("mahaly-product-auth-ready", () => {
      void reloadCounts();
      fetchWarehouses()
        .then((wh) => {
          if (Array.isArray(wh) && wh[0]?.id) setDefaultWarehouse(String(wh[0].id));
        })
        .catch(() => {});
    });
    return stop;
  }, [reloadCounts]);
  const resolveVariant = (line) => {
    const pid = String(line.id || "");
    const barcode = String(line.barcode || "");
    for (const p of a || []) {
      const match =
        String(p.id) === pid ||
        String(p.code) === barcode ||
        String(p.barcode) === barcode;
      if (!match) continue;
      const variants = Array.isArray(p.variants) ? p.variants : [];
      const v = variants[0];
      if (v?.id) return String(v.id);
      if (p.variant_id) return String(p.variant_id);
    }
    return pid;
  };
  const persistCount = async (lines, settle) => {
    if (!defaultWarehouse) throw new Error(t === "ar" ? "لا يوجد مخزن" : "No warehouse");
    const created = await createStockCount({
      warehouse: defaultWarehouse,
      count_mode: "filter",
      notes: t === "ar" ? "جرد من شاشة المنتجات" : "Stock count from products",
      lines: (lines || []).map((line) => ({
        variant: resolveVariant(line),
        system_qty: String(line.bookQty ?? 0),
        counted_qty: String(line.actualQty ?? 0),
      })),
    });
    if (settle) await approveStockCount(created.id);
    await reloadCounts();
  };

  const n = t === "ar",
    [o, l] = React.useState(false),
    [r, i] = React.useState(""),
    [p, x] = React.useState(false),
    [j, u] = React.useState(""),
    [y, g] = React.useState(""),
    [w, k] = React.useState(""),
    [M, F] = React.useState(""),
    [c, T] = React.useState(""),
    [se, B] = React.useState(1),
    [W, f] = React.useState(10),
    [Z, D] = React.useState(false),
    [fe, V] = React.useState("table"),
    [te, ae] = React.useState(null),
    [_, oe] = React.useState([]),
    [ne, le] = React.useState("date"),
    [b, he] = React.useState("desc");
  React.useEffect(() => {
    const P = () => ae(null);
    return (
      te && window.addEventListener("click", P),
      () => window.removeEventListener("click", P)
    );
  }, [te]);
  const v = [
      { key: "actions", labelEn: "Actions", labelAr: "الإجراءات" },
      { key: "select", labelEn: "Selection Checkbox", labelAr: "مربع التحديد" },
      { key: "date", labelEn: "Date", labelAr: "التاريخ" },
      {
        key: "inventoryNumber",
        labelEn: "Inventory Number",
        labelAr: "رقم الجرد",
      },
      { key: "username", labelEn: "User Name", labelAr: "اسم المستخدم" },
      {
        key: "diffValue",
        labelEn: "Difference Value",
        labelAr: "قيمة الفروقات",
      },
      { key: "status", labelEn: "Status", labelAr: "حالة الجرد" },
    ],
    S = {
      actions: true,
      select: false,
      date: true,
      inventoryNumber: true,
      username: true,
      diffValue: true,
      status: true,
    },
    [E, I] = React.useState(S),
    re = () => {
      (u(""), g(""), k(""), F(""), T(""), B(1));
    },
    xe = React.useMemo(
      () =>
        y1.filter((P) => {
          if (r) {
            const U = r.toLowerCase().trim(),
              X = P.status === "settled" ? "تمت التسوية" : "معلق كمسودة";
            if (!(
              P.id.toLowerCase().includes(U) ||
              P.username.toLowerCase().includes(U) ||
              P.date.toLowerCase().includes(U) ||
              String(P.diffValue).includes(U) ||
              X.includes(U)
            ))
              return false;
          }
          return !(
            (j && !P.date.includes(j)) ||
            (y && !P.id.toLowerCase().includes(y.toLowerCase().trim())) ||
            (w && !P.username.toLowerCase().includes(w.toLowerCase().trim())) ||
            (M && !String(P.diffValue).includes(M.trim())) ||
            (c && P.status !== c)
          );
        }),
      [r, j, y, w, M, c],
    ),
    C = React.useMemo(
      () =>
        [...xe].sort((P, U) => {
          let X = P[ne] ?? "",
            K = U[ne] ?? "";
          return (
            ne === "inventoryNumber" && ((X = P.id), (K = U.id)),
            typeof X == "number" && typeof K == "number"
              ? b === "asc"
                ? X - K
                : K - X
              : b === "asc"
                ? String(X).localeCompare(String(K), "ar")
                : String(K).localeCompare(String(X), "ar")
          );
        }),
      [xe, ne, b],
    ),
    N = Math.ceil(C.length / W) || 1,
    q = C.slice((se - 1) * W, se * W),
    Y = (P) => {
      ne === P ? he(b === "asc" ? "desc" : "asc") : (le(P), he("asc"));
    },
    de = q.length > 0 && q.every((P) => _.includes(P.id)),
    z = q.some((P) => _.includes(P.id)) && !de,
    $ = () => {
      if (de) {
        const P = q.map((U) => U.id);
        oe(_.filter((U) => !P.includes(U)));
      } else {
        const P = Array.from(new Set([..._, ...q.map((U) => U.id)]));
        oe(P);
      }
    },
    H = (P) => {
      _.includes(P) ? oe(_.filter((U) => U !== P)) : oe([..._, P]);
    };
  return jsxs("div", {
    className: cn(
      "space-y-[20px] font-sans",
      n && "rtl font-[Cairo] text-right",
    ),
    children: [
      o &&
        jsx(InventoryCheckCreateCanvas, {
          lang: t,
          products: a,
          onClose: () => l(false),
          onSaveDraft: (P) => {
            void persistCount(P, false)
              .then(() => l(false))
              .catch((e) => console.error(e));
          },
          onSettle: (P) => {
            void persistCount(P, true)
              .then(() => l(false))
              .catch((e) => console.error(e));
          },
        }),
      jsx("div", {
        className:
          "bg-white shadow-sm border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[10px] -mx-[8px] mb-[20px]",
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
                    jsx(Package, {
                      className: "w-5 h-5 text-orange-500 shrink-0",
                    }),
                    jsx("span", {
                      className: "truncate",
                      children: n ? "جرد الأصناف" : "Inventory Check",
                    }),
                  ],
                }),
                jsx("p", {
                  className: "text-[10px] sm:text-xs text-slate-500 truncate",
                  children: n
                    ? "اداره عمليات جرد الاصناف وتسويه الفروقات"
                    : "Manage inventory checks and settle differences",
                }),
              ],
            }),
            jsx("div", {
              className: "flex items-center gap-2 shrink-0",
              children: jsxs("button", {
                onClick: () => l(true),
                className:
                  "px-3 w-[70px] sm:w-auto sm:min-w-[190px] bg-[#FF6900] hover:bg-[#e65c00] text-white font-extrabold rounded-[5px] shadow-md transition-all flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider h-[32px] shrink-0",
                title: n ? "إضافة جرد جديد" : "Add New Inventory Check",
                children: [
                  jsx(Plus, { size: 16 }),
                  jsx("span", {
                    className:
                      "text-[11px] whitespace-nowrap font-black hidden sm:inline-block",
                    children: n ? "إضافة جرد جديد" : "Add New Inventory Check",
                  }),
                ],
              }),
            }),
          ],
        }),
      }),
      jsxs("div", {
        className:
          "bg-white border border-gray-300 rounded-[5px] overflow-visible shadow-sm relative -mx-[8px]",
        children: [
          jsxs("div", {
            className:
              "sm:hidden flex flex-col gap-2 p-2 bg-white border-b border-gray-200",
            children: [
              jsxs("div", {
                className: "flex items-center gap-2",
                children: [
                  jsx(ExportDataButton, {
                    lang: t,
                    title: n ? "جرد الأصناف" : "Inventory Check",
                    data: C.map((P, U) => ({
                      "#": U + 1,
                      [n ? "رقم الجرد" : "Inventory No"]: P.id,
                      [n ? "التاريخ" : "Date"]: P.date,
                      [n ? "القائم بالجرد" : "User"]: P.username,
                      [n ? "قيمة الفروقات" : "Difference Value"]: P.diffValue,
                      [n ? "الحالة" : "Status"]:
                        P.status === "settled"
                          ? n
                            ? "تمت التسوية"
                            : "Settled"
                          : n
                            ? "معلق كمسودة"
                            : "Pending Draft",
                    })),
                    hideText: true,
                    style: {
                      width: "32px",
                      height: "32px",
                      borderRadius: "5px",
                    },
                  }),
                  jsxs("div", {
                    className: "flex-1 min-w-0 relative",
                    children: [
                      jsx(Search, {
                        size: 14,
                        className:
                          "absolute left-2.5 rtl:right-2.5 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                      }),
                      jsx("input", {
                        type: "text",
                        value: r,
                        onChange: (P) => {
                          (i(P.target.value), B(1));
                        },
                        placeholder: n ? "بحث..." : "Search...",
                        className:
                          "w-full text-xs h-[32px] pl-7 pr-7 rtl:pr-7 rtl:pl-7 bg-slate-50 border border-gray-200 rounded-[5px] outline-none focus:border-[#FF6900] focus:bg-white transition-colors",
                      }),
                      r &&
                        jsx("button", {
                          type: "button",
                          onClick: () => {
                            (i(""), B(1));
                          },
                          className:
                            "absolute right-2 rtl:left-2 rtl:right-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#FF6900]",
                          children: jsx(XIcon, { size: 12 }),
                        }),
                    ],
                  }),
                  jsx("button", {
                    type: "button",
                    onClick: () => D(true),
                    className:
                      "w-[32px] h-[32px] flex items-center justify-center text-slate-600 bg-white border border-gray-200 hover:border-[#FF6900] hover:text-[#FF6900] rounded-[5px] shadow-2xs transition-all cursor-pointer shrink-0",
                    title: n ? "تخصيص الأعمدة" : "Customize Columns",
                    children: jsx(Settings, { size: 15 }),
                  }),
                ],
              }),
              _.length > 0 &&
                jsxs("div", {
                  className:
                    "flex items-center justify-between px-3 py-1.5 bg-orange-50 border border-orange-200 rounded-[5px] text-[11px] font-bold text-orange-800 animate-in fade-in duration-150",
                  children: [
                    jsx("span", {
                      children: n
                        ? `تم تحديد: ${_.length}`
                        : `Selected: ${_.length}`,
                    }),
                    jsx("button", {
                      type: "button",
                      onClick: () => oe([]),
                      className:
                        "text-[#FF6900] hover:underline font-extrabold cursor-pointer",
                      children: n ? "إلغاء التحديد" : "Deselect All",
                    }),
                  ],
                }),
            ],
          }),
          jsxs("div", {
            className:
              "hidden sm:flex h-[50px] px-3.5 border-b border-[#eaeff2] bg-slate-50/50 flex-row justify-between items-center gap-3.5 w-full",
            children: [
              jsxs("div", {
                className: "flex items-center gap-2",
                children: [
                  jsx(ExportDataButton, {
                    lang: t,
                    title: n ? "جرد الأصناف" : "Inventory Check",
                    data: C.map((P, U) => ({
                      "#": U + 1,
                      [n ? "رقم الجرد" : "Inventory No"]: P.id,
                      [n ? "التاريخ" : "Date"]: P.date,
                      [n ? "القائم بالجرد" : "User"]: P.username,
                      [n ? "قيمة الفروقات" : "Difference Value"]: P.diffValue,
                      [n ? "الحالة" : "Status"]:
                        P.status === "settled"
                          ? n
                            ? "تمت التسوية"
                            : "Settled"
                          : n
                            ? "معلق كمسودة"
                            : "Pending Draft",
                    })),
                    hideText: true,
                    style: {
                      width: "32px",
                      height: "32px",
                      borderRadius: "5px",
                    },
                  }),
                  jsx("button", {
                    type: "button",
                    onClick: () => D(true),
                    className:
                      "w-[32px] h-[32px] flex items-center justify-center text-orange-500 bg-white border border-gray-300 hover:border-orange-400 hover:bg-orange-50 rounded-[5px] shadow-sm transition-all cursor-pointer active:scale-95 shrink-0",
                    title: n ? "تخصيص الأعمدة" : "Customize Columns",
                    children: jsx(Settings, { size: 15 }),
                  }),
                  jsx(ColumnCustomizerModal, {
                    isOpen: Z,
                    onClose: () => D(false),
                    columns: v,
                    visibleColumns: E,
                    onApply: (P) => I(P),
                    lang: t,
                    title: n ? "شاشة تخصيص الأعمدة" : "Customize Columns",
                    subtitle: n
                      ? "أعمدة جرد الأصناف"
                      : "Inventory Check Columns",
                  }),
                  jsx("div", {
                    className: "h-6 w-px bg-slate-200 hidden sm:block",
                  }),
                  jsx("button", {
                    type: "button",
                    onClick: () => V(fe === "table" ? "kanban" : "table"),
                    className:
                      "h-[32px] px-3 flex items-center justify-center gap-1.5 bg-white border border-gray-300 rounded-[5px] hover:border-orange-400 hover:text-orange-500 text-slate-650 hover:shadow-xs transition cursor-pointer select-none font-black text-[11px]",
                    title: n ? "تبديل العرض" : "Toggle View",
                    children:
                      fe === "table"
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
                    type: "button",
                    onClick: () => x(!p),
                    className: cn(
                      "w-[32px] h-[32px] flex items-center justify-center rounded-[5px] border transition cursor-pointer select-none shrink-0",
                      p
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
                        value: r,
                        onChange: (P) => {
                          (i(P.target.value), B(1));
                        },
                        placeholder: n
                          ? "بحث برقم الجرد، أو المستخدم..."
                          : "Search by ID or User...",
                        className:
                          "w-full text-xs p-2 pl-8 pr-8 rtl:pr-8 rtl:pl-8 bg-white border border-gray-300 rounded-[5px] outline-none focus:border-orange-400 transition h-[32px]",
                      }),
                      r &&
                        jsx("button", {
                          type: "button",
                          onClick: () => {
                            (i(""), B(1));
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
          fe === "table"
            ? jsxs(Fragment, {
                children: [
                  jsx("div", {
                    className:
                      "hidden sm:block overflow-x-auto relative bg-white min-h-[380px]",
                    children: jsxs("table", {
                      className:
                        "w-full border-collapse text-right text-xs font-bold text-slate-700",
                      children: [
                        jsxs("thead", {
                          className:
                            "sticky top-0 z-30 bg-[#FF6900] text-white select-none",
                          children: [
                            jsxs("tr", {
                              className:
                                "bg-[#FF6900] text-white font-extrabold border-b border-orange-600 h-[38px]",
                              children: [
                                E.actions &&
                                  jsx("th", {
                                    className:
                                      "w-[45px] min-w-[45px] max-w-[45px] px-1 py-2 text-center font-bold border-e border-orange-400/50",
                                  }),
                                (E.select || _.length > 0) &&
                                  jsx("th", {
                                    className:
                                      "w-[36px] min-w-[36px] max-w-[36px] text-center p-1 border-e border-orange-400/50",
                                    children: jsx("button", {
                                      type: "button",
                                      onClick: $,
                                      className:
                                        "w-4 h-4 mx-auto rounded-[3px] border border-white/80 flex items-center justify-center cursor-pointer transition-all bg-white",
                                      title: de
                                        ? n
                                          ? "إلغاء تحديد الكل"
                                          : "Deselect All"
                                        : n
                                          ? "تحديد الكل"
                                          : "Select All",
                                      children: de
                                        ? jsx("div", {
                                            className:
                                              "w-full h-full bg-[#FF6900] rounded-[2px] flex items-center justify-center text-white",
                                            children: jsx(Check, {
                                              size: 11,
                                              strokeWidth: 3,
                                            }),
                                          })
                                        : z
                                          ? jsx("div", {
                                              className:
                                                "w-full h-full bg-[#FF6900] rounded-[2px] flex items-center justify-center text-white",
                                              children: jsx(Minus, {
                                                size: 11,
                                                strokeWidth: 3,
                                              }),
                                            })
                                          : null,
                                    }),
                                  }),
                                E.date &&
                                  jsx("th", {
                                    onClick: () => Y("date"),
                                    className:
                                      "p-3 cursor-pointer hover:bg-orange-600/60 transition border-e border-orange-400/50",
                                    children: jsxs("div", {
                                      className: "flex items-center gap-1",
                                      children: [
                                        jsx("span", {
                                          children: n ? "التاريخ" : "Date",
                                        }),
                                        ne === "date"
                                          ? b === "asc"
                                            ? jsx(ChevronUp, { size: 12 })
                                            : jsx(ChevronDown, { size: 12 })
                                          : jsx(ArrowUpDown, {
                                              size: 11,
                                              className: "opacity-60",
                                            }),
                                      ],
                                    }),
                                  }),
                                E.inventoryNumber &&
                                  jsx("th", {
                                    onClick: () => Y("inventoryNumber"),
                                    className:
                                      "p-3 cursor-pointer hover:bg-orange-600/60 transition border-e border-orange-400/50",
                                    children: jsxs("div", {
                                      className: "flex items-center gap-1",
                                      children: [
                                        jsx("span", {
                                          children: n
                                            ? "رقم الجرد"
                                            : "Inventory No",
                                        }),
                                        ne === "inventoryNumber"
                                          ? b === "asc"
                                            ? jsx(ChevronUp, { size: 12 })
                                            : jsx(ChevronDown, { size: 12 })
                                          : jsx(ArrowUpDown, {
                                              size: 11,
                                              className: "opacity-60",
                                            }),
                                      ],
                                    }),
                                  }),
                                E.username &&
                                  jsx("th", {
                                    onClick: () => Y("username"),
                                    className:
                                      "p-3 cursor-pointer hover:bg-orange-600/60 transition border-e border-orange-400/50",
                                    children: jsxs("div", {
                                      className: "flex items-center gap-1",
                                      children: [
                                        jsx("span", {
                                          children: n
                                            ? "اسم المستخدم"
                                            : "User Name",
                                        }),
                                        ne === "username"
                                          ? b === "asc"
                                            ? jsx(ChevronUp, { size: 12 })
                                            : jsx(ChevronDown, { size: 12 })
                                          : jsx(ArrowUpDown, {
                                              size: 11,
                                              className: "opacity-60",
                                            }),
                                      ],
                                    }),
                                  }),
                                E.diffValue &&
                                  jsx("th", {
                                    onClick: () => Y("diffValue"),
                                    className:
                                      "p-3 text-center cursor-pointer hover:bg-orange-600/60 transition border-e border-orange-400/50",
                                    children: jsxs("div", {
                                      className:
                                        "flex items-center justify-center gap-1",
                                      children: [
                                        jsx("span", {
                                          children: n
                                            ? "قيمة الفروقات"
                                            : "Difference Value",
                                        }),
                                        ne === "diffValue"
                                          ? b === "asc"
                                            ? jsx(ChevronUp, { size: 12 })
                                            : jsx(ChevronDown, { size: 12 })
                                          : jsx(ArrowUpDown, {
                                              size: 11,
                                              className: "opacity-60",
                                            }),
                                      ],
                                    }),
                                  }),
                                E.status &&
                                  jsx("th", {
                                    onClick: () => Y("status"),
                                    className:
                                      "p-3 text-center cursor-pointer hover:bg-orange-600/60 transition border-e border-orange-400/50",
                                    children: jsxs("div", {
                                      className:
                                        "flex items-center justify-center gap-1",
                                      children: [
                                        jsx("span", {
                                          children: n ? "حالة الجرد" : "Status",
                                        }),
                                        ne === "status"
                                          ? b === "asc"
                                            ? jsx(ChevronUp, { size: 12 })
                                            : jsx(ChevronDown, { size: 12 })
                                          : jsx(ArrowUpDown, {
                                              size: 11,
                                              className: "opacity-60",
                                            }),
                                      ],
                                    }),
                                  }),
                              ],
                            }),
                            p &&
                              jsxs("tr", {
                                className:
                                  "bg-slate-100 border-b border-gray-300 text-slate-700 animate-in fade-in slide-in-from-top-1 duration-150",
                                children: [
                                  E.actions &&
                                    jsx("td", {
                                      className:
                                        "w-[45px] min-w-[45px] max-w-[45px] p-[1.5px] border-e border-gray-200 h-[34px] text-center",
                                      children: jsx("button", {
                                        type: "button",
                                        onClick: re,
                                        className:
                                          "w-[28px] h-[28px] flex items-center justify-center mx-auto text-red-500 hover:text-red-700 stroke-[2.5] hover:bg-red-50 rounded-[3px] transition-colors cursor-pointer",
                                        title: n
                                          ? "مسح جميع الفلاتر"
                                          : "Clear all filters",
                                        children: jsx(XIcon, {
                                          size: 14,
                                          className: "stroke-[2.5]",
                                        }),
                                      }),
                                    }),
                                  (E.select || _.length > 0) &&
                                    jsx("td", {
                                      className:
                                        "w-[36px] min-w-[36px] max-w-[36px] p-1 border-e border-gray-200",
                                    }),
                                  E.date &&
                                    jsx("td", {
                                      className:
                                        "p-[1.5px] border-e border-gray-200",
                                      children: jsx("div", {
                                        className: "relative flex items-center",
                                        children: jsx("input", {
                                          type: "date",
                                          value: j,
                                          onChange: (P) => {
                                            (u(P.target.value), B(1));
                                          },
                                          className:
                                            "w-full h-[34px] px-1 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none transition-colors font-bold text-slate-700 text-xs text-center font-mono cursor-pointer",
                                        }),
                                      }),
                                    }),
                                  E.inventoryNumber &&
                                    jsx("td", {
                                      className:
                                        "p-[1.5px] border-e border-gray-200",
                                      children: jsxs("div", {
                                        className: "relative flex items-center",
                                        children: [
                                          jsx("input", {
                                            type: "text",
                                            value: y,
                                            onChange: (P) => {
                                              (g(P.target.value), B(1));
                                            },
                                            placeholder: n
                                              ? "بحث..."
                                              : "Search...",
                                            className:
                                              "w-full h-[34px] px-2 rtl:pl-7 rtl:pr-2 ltr:pr-7 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none transition-colors font-bold text-slate-700 placeholder:text-slate-400 placeholder:font-normal text-xs text-center",
                                          }),
                                          jsx(Search, {
                                            size: 12,
                                            className:
                                              "absolute rtl:left-2 ltr:right-2 text-slate-400 pointer-events-none",
                                          }),
                                          y &&
                                            jsx("button", {
                                              type: "button",
                                              onClick: () => {
                                                (g(""), B(1));
                                              },
                                              className:
                                                "absolute rtl:left-5 ltr:right-5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500",
                                              children: jsx(XIcon, {
                                                size: 11,
                                              }),
                                            }),
                                        ],
                                      }),
                                    }),
                                  E.username &&
                                    jsx("td", {
                                      className:
                                        "p-[1.5px] border-e border-gray-200",
                                      children: jsxs("div", {
                                        className: "relative flex items-center",
                                        children: [
                                          jsx("input", {
                                            type: "text",
                                            value: w,
                                            onChange: (P) => {
                                              (k(P.target.value), B(1));
                                            },
                                            placeholder: n
                                              ? "بحث..."
                                              : "Search...",
                                            className:
                                              "w-full h-[34px] px-2 rtl:pl-7 rtl:pr-2 ltr:pr-7 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none transition-colors font-bold text-slate-700 placeholder:text-slate-400 placeholder:font-normal text-xs",
                                          }),
                                          jsx(Search, {
                                            size: 12,
                                            className:
                                              "absolute rtl:left-2 ltr:right-2 text-slate-400 pointer-events-none",
                                          }),
                                          w &&
                                            jsx("button", {
                                              type: "button",
                                              onClick: () => {
                                                (k(""), B(1));
                                              },
                                              className:
                                                "absolute rtl:left-5 ltr:right-5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500",
                                              children: jsx(XIcon, {
                                                size: 11,
                                              }),
                                            }),
                                        ],
                                      }),
                                    }),
                                  E.diffValue &&
                                    jsx("td", {
                                      className:
                                        "p-[1.5px] border-e border-gray-200",
                                      children: jsxs("div", {
                                        className: "relative flex items-center",
                                        children: [
                                          jsx("input", {
                                            type: "text",
                                            value: M,
                                            onChange: (P) => {
                                              (F(P.target.value), B(1));
                                            },
                                            placeholder: n
                                              ? "بحث..."
                                              : "Search...",
                                            className:
                                              "w-full h-[34px] px-2 rtl:pl-7 rtl:pr-2 ltr:pr-7 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none transition-colors font-bold text-slate-700 placeholder:text-slate-400 placeholder:font-normal text-xs text-center",
                                          }),
                                          jsx(Search, {
                                            size: 12,
                                            className:
                                              "absolute rtl:left-2 ltr:right-2 text-slate-400 pointer-events-none",
                                          }),
                                          M &&
                                            jsx("button", {
                                              type: "button",
                                              onClick: () => {
                                                (F(""), B(1));
                                              },
                                              className:
                                                "absolute rtl:left-5 ltr:right-5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500",
                                              children: jsx(XIcon, {
                                                size: 11,
                                              }),
                                            }),
                                        ],
                                      }),
                                    }),
                                  E.status &&
                                    jsx("td", {
                                      className:
                                        "p-[1.5px] border-e border-gray-200",
                                      children: jsxs("select", {
                                        value: c,
                                        onChange: (P) => {
                                          (T(P.target.value), B(1));
                                        },
                                        className:
                                          "w-full h-[34px] px-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none transition-colors font-bold text-slate-700 text-xs cursor-pointer text-center",
                                        children: [
                                          jsx("option", {
                                            value: "",
                                            children: n ? "الكل" : "All",
                                          }),
                                          jsx("option", {
                                            value: "settled",
                                            children: n
                                              ? "تمت التسوية"
                                              : "Settled",
                                          }),
                                          jsx("option", {
                                            value: "pending",
                                            children: n
                                              ? "معلق كمسودة"
                                              : "Pending",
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
                            q.map((P, U) => {
                              const X = _.includes(P.id);
                              return jsxs(
                                "tr",
                                {
                                  onClick: () => H(P.id),
                                  className: cn(
                                    "h-[40px] transition-colors cursor-pointer select-none",
                                    X
                                      ? "bg-orange-50/80 hover:bg-orange-100/70 border-orange-200"
                                      : U % 2 === 0
                                        ? "bg-white hover:bg-slate-50"
                                        : "bg-slate-50/40 hover:bg-slate-100/60",
                                  ),
                                  children: [
                                    E.actions &&
                                      jsxs("td", {
                                        className:
                                          "w-[45px] min-w-[45px] max-w-[45px] text-center p-0.5 border-e border-gray-200 relative",
                                        onClick: (K) => K.stopPropagation(),
                                        children: [
                                          jsx("button", {
                                            type: "button",
                                            onClick: (K) => {
                                              K.stopPropagation();
                                              const G = te === P.id;
                                              ae(G ? null : P.id);
                                            },
                                            className: cn(
                                              "w-[28px] h-[28px] rounded-[4px] flex items-center justify-center transition-all duration-150 cursor-pointer mx-auto",
                                              te === P.id
                                                ? "border border-[#FF6900] text-[#FF6900] bg-orange-50/40 shadow-2xs"
                                                : "border border-transparent hover:border-[#FF6900] text-slate-500 hover:text-[#FF6900] hover:bg-orange-50/20",
                                            ),
                                            title: n
                                              ? "خيارات الإذن"
                                              : "Options",
                                            children: jsx(EllipsisVertical, {
                                              size: 14,
                                            }),
                                          }),
                                          te === P.id &&
                                            jsxs("div", {
                                              onClick: (K) =>
                                                K.stopPropagation(),
                                              className: cn(
                                                "absolute z-50 top-9 bg-white border border-gray-200 rounded-[8px] shadow-xl py-1 min-w-[150px] w-max text-xs font-bold text-slate-700",
                                                n ? "left-1" : "right-1",
                                              ),
                                              children: [
                                                jsxs("button", {
                                                  type: "button",
                                                  onClick: () => ae(null),
                                                  className:
                                                    "w-full px-3 py-2 text-start hover:bg-slate-100 flex items-center gap-2.5 transition-colors cursor-pointer text-slate-700",
                                                  children: [
                                                    jsx(Eye, {
                                                      size: 14,
                                                      className: "text-sky-500",
                                                    }),
                                                    jsx("span", {
                                                      children: n
                                                        ? "عرض"
                                                        : "View",
                                                    }),
                                                  ],
                                                }),
                                                jsxs("button", {
                                                  type: "button",
                                                  onClick: () => ae(null),
                                                  className:
                                                    "w-full px-3 py-2 text-start hover:bg-slate-100 flex items-center gap-2.5 transition-colors cursor-pointer text-slate-700",
                                                  children: [
                                                    jsx(Pen, {
                                                      size: 14,
                                                      className:
                                                        "text-[#FF6900]",
                                                    }),
                                                    jsx("span", {
                                                      children: n
                                                        ? "تعديل"
                                                        : "Edit",
                                                    }),
                                                  ],
                                                }),
                                                jsxs("button", {
                                                  type: "button",
                                                  onClick: () => ae(null),
                                                  className:
                                                    "w-full px-3 py-2 text-start hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer text-rose-600",
                                                  children: [
                                                    jsx(Trash2, {
                                                      size: 14,
                                                      className:
                                                        "text-rose-500",
                                                    }),
                                                    jsx("span", {
                                                      children: n
                                                        ? "حذف"
                                                        : "Delete",
                                                    }),
                                                  ],
                                                }),
                                              ],
                                            }),
                                        ],
                                      }),
                                    (E.select || _.length > 0) &&
                                      jsx("td", {
                                        className:
                                          "w-[36px] min-w-[36px] max-w-[36px] text-center p-1 border-e border-gray-200",
                                        onClick: (K) => K.stopPropagation(),
                                        children: jsx("input", {
                                          type: "checkbox",
                                          checked: X,
                                          onChange: () => H(P.id),
                                          className:
                                            "w-4 h-4 accent-[#FF6900] cursor-pointer rounded",
                                        }),
                                      }),
                                    E.date &&
                                      jsx("td", {
                                        className:
                                          "px-4 py-2 font-bold text-slate-700 border-e border-gray-200 whitespace-nowrap",
                                        children: P.date,
                                      }),
                                    E.inventoryNumber &&
                                      jsx("td", {
                                        className:
                                          "px-4 py-2 font-mono font-black text-[#FF6900] border-e border-gray-200 whitespace-nowrap",
                                        children: P.id,
                                      }),
                                    E.username &&
                                      jsx("td", {
                                        className:
                                          "px-4 py-2 font-bold text-slate-700 border-e border-gray-200 whitespace-nowrap",
                                        children: P.username,
                                      }),
                                    E.diffValue &&
                                      jsx("td", {
                                        className:
                                          "px-4 py-2 text-center border-e border-gray-200 whitespace-nowrap",
                                        children: jsxs("span", {
                                          className: cn(
                                            "font-black text-xs",
                                            P.diffValue > 0
                                              ? "text-emerald-700"
                                              : P.diffValue < 0
                                                ? "text-red-700"
                                                : "text-slate-600",
                                          ),
                                          children: [
                                            P.diffValue > 0 ? "+" : "",
                                            P.diffValue,
                                          ],
                                        }),
                                      }),
                                    E.status &&
                                      jsx("td", {
                                        className:
                                          "px-4 py-2 text-center border-e border-gray-200 whitespace-nowrap font-bold text-slate-700",
                                        children:
                                          P.status === "settled"
                                            ? n
                                              ? "تمت التسوية"
                                              : "Settled"
                                            : n
                                              ? "معلق كمسودة"
                                              : "Pending",
                                      }),
                                  ],
                                },
                                P.id,
                              );
                            }),
                            q.length === 0 &&
                              jsx("tr", {
                                children: jsx("td", {
                                  colSpan: 10,
                                  className:
                                    "px-4 py-12 text-center text-slate-400 font-bold",
                                  children: n
                                    ? "لا توجد بيانات مطابقة لمعايير البحث حالياً"
                                    : "No inventory checks found matching search criteria",
                                }),
                              }),
                          ],
                        }),
                      ],
                    }),
                  }),
                  jsxs("div", {
                    className:
                      "sm:hidden flex flex-col gap-2.5 p-2 bg-slate-50/50",
                    children: [
                      q.map((P) => {
                        const U = _.includes(P.id);
                        return jsxs(
                          "div",
                          {
                            onClick: () => H(P.id),
                            className: cn(
                              "bg-white border rounded-[8px] p-3.5 shadow-2xs transition-all relative flex flex-col justify-between cursor-pointer select-none",
                              U
                                ? "border-orange-300 bg-orange-50/50 ring-1 ring-[#FF6900]"
                                : "border-gray-200 hover:border-orange-300",
                            ),
                            children: [
                              jsxs("div", {
                                className:
                                  "flex items-center justify-between pb-2 border-b border-gray-100 mb-2.5",
                                children: [
                                  jsxs("div", {
                                    className:
                                      "flex items-center gap-2 cursor-pointer select-none",
                                    onClick: (X) => X.stopPropagation(),
                                    children: [
                                      jsx("input", {
                                        type: "checkbox",
                                        checked: U,
                                        onChange: () => H(P.id),
                                        className:
                                          "w-4 h-4 accent-[#FF6900] cursor-pointer rounded",
                                      }),
                                      jsx("span", {
                                        className:
                                          "font-mono text-xs font-black text-[#FF6900]",
                                        children: P.id,
                                      }),
                                    ],
                                  }),
                                  jsxs("div", {
                                    className: "flex items-center gap-2",
                                    children: [
                                      jsx("span", {
                                        className: cn(
                                          "text-[11px] font-extrabold",
                                          P.status === "settled"
                                            ? "text-emerald-700"
                                            : "text-amber-700",
                                        ),
                                        children:
                                          P.status === "settled"
                                            ? n
                                              ? "تمت التسوية"
                                              : "Settled"
                                            : n
                                              ? "معلق كمسودة"
                                              : "Pending",
                                      }),
                                      jsxs("div", {
                                        className: "relative",
                                        onClick: (X) => X.stopPropagation(),
                                        children: [
                                          jsx("button", {
                                            type: "button",
                                            onClick: (X) => {
                                              X.stopPropagation();
                                              const K = te === `card-${P.id}`;
                                              ae(K ? null : `card-${P.id}`);
                                            },
                                            className: cn(
                                              "w-[28px] h-[28px] rounded-[4px] flex items-center justify-center transition-all duration-150 cursor-pointer",
                                              te === `card-${P.id}`
                                                ? "border border-[#FF6900] text-[#FF6900] bg-orange-50/40 shadow-2xs"
                                                : "border border-transparent hover:border-[#FF6900] text-slate-500 hover:text-[#FF6900] hover:bg-orange-50/20",
                                            ),
                                            title: n ? "خيارات" : "Options",
                                            children: jsx(EllipsisVertical, {
                                              size: 14,
                                            }),
                                          }),
                                          te === `card-${P.id}` &&
                                            jsxs("div", {
                                              onClick: (X) =>
                                                X.stopPropagation(),
                                              className: cn(
                                                "absolute z-50 top-8 bg-white border border-gray-200 rounded-[8px] shadow-xl py-1 min-w-[150px] w-max text-xs font-bold text-slate-700",
                                                n ? "left-0" : "right-0",
                                              ),
                                              children: [
                                                jsxs("button", {
                                                  type: "button",
                                                  onClick: () => ae(null),
                                                  className:
                                                    "w-full px-3 py-2 text-start hover:bg-slate-100 flex items-center gap-2.5 transition-colors cursor-pointer text-slate-700",
                                                  children: [
                                                    jsx(Eye, {
                                                      size: 14,
                                                      className: "text-sky-500",
                                                    }),
                                                    jsx("span", {
                                                      children: n
                                                        ? "عرض"
                                                        : "View",
                                                    }),
                                                  ],
                                                }),
                                                jsxs("button", {
                                                  type: "button",
                                                  onClick: () => ae(null),
                                                  className:
                                                    "w-full px-3 py-2 text-start hover:bg-slate-100 flex items-center gap-2.5 transition-colors cursor-pointer text-slate-700",
                                                  children: [
                                                    jsx(Pen, {
                                                      size: 14,
                                                      className:
                                                        "text-[#FF6900]",
                                                    }),
                                                    jsx("span", {
                                                      children: n
                                                        ? "تعديل"
                                                        : "Edit",
                                                    }),
                                                  ],
                                                }),
                                                jsxs("button", {
                                                  type: "button",
                                                  onClick: () => ae(null),
                                                  className:
                                                    "w-full px-3 py-2 text-start hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer text-rose-600",
                                                  children: [
                                                    jsx(Trash2, {
                                                      size: 14,
                                                      className:
                                                        "text-rose-500",
                                                    }),
                                                    jsx("span", {
                                                      children: n
                                                        ? "حذف"
                                                        : "Delete",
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
                                className: "grid grid-cols-2 gap-2 text-xs",
                                children: [
                                  jsxs("div", {
                                    className: "flex flex-col",
                                    children: [
                                      jsx("span", {
                                        className:
                                          "text-[10px] text-slate-400 font-bold",
                                        children: n ? "التاريخ" : "Date",
                                      }),
                                      jsx("span", {
                                        className: "font-bold text-slate-800",
                                        children: P.date,
                                      }),
                                    ],
                                  }),
                                  jsxs("div", {
                                    className: "flex flex-col",
                                    children: [
                                      jsx("span", {
                                        className:
                                          "text-[10px] text-slate-400 font-bold",
                                        children: n ? "القائم بالجرد" : "User",
                                      }),
                                      jsx("span", {
                                        className: "font-bold text-slate-800",
                                        children: P.username,
                                      }),
                                    ],
                                  }),
                                  jsx("div", {
                                    className:
                                      "flex flex-col col-span-2 pt-1 border-t border-slate-100 mt-1",
                                    children: jsxs("div", {
                                      className:
                                        "flex justify-between items-center",
                                      children: [
                                        jsx("span", {
                                          className:
                                            "text-[10px] text-slate-400 font-bold",
                                          children: n
                                            ? "قيمة الفروقات:"
                                            : "Differences:",
                                        }),
                                        jsxs("span", {
                                          className: cn(
                                            "font-black text-xs",
                                            P.diffValue > 0
                                              ? "text-emerald-700"
                                              : P.diffValue < 0
                                                ? "text-red-700"
                                                : "text-slate-600",
                                          ),
                                          children: [
                                            P.diffValue > 0 ? "+" : "",
                                            P.diffValue,
                                          ],
                                        }),
                                      ],
                                    }),
                                  }),
                                ],
                              }),
                            ],
                          },
                          `mob-${P.id}`,
                        );
                      }),
                      q.length === 0 &&
                        jsx("div", {
                          className:
                            "py-12 text-center text-slate-400 font-bold bg-white rounded-xl border border-gray-200",
                          children: n
                            ? "لا توجد بيانات مطابقة لمعايير البحث حالياً"
                            : "No inventory checks found matching search criteria",
                        }),
                    ],
                  }),
                ],
              })
            : jsxs("div", {
                className:
                  "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4 bg-slate-50/50",
                children: [
                  q.map((P) => {
                    const U = _.includes(P.id);
                    return jsxs(
                      "div",
                      {
                        onClick: () => H(P.id),
                        className: cn(
                          "bg-white border rounded-[8px] p-4 shadow-2xs transition-all relative flex flex-col justify-between cursor-pointer select-none",
                          U
                            ? "border-orange-300 bg-orange-50/50 ring-1 ring-[#FF6900]"
                            : "border-gray-200 hover:border-orange-300",
                        ),
                        children: [
                          jsxs("div", {
                            className:
                              "flex items-center justify-between pb-2.5 border-b border-gray-100 mb-3",
                            children: [
                              jsxs("div", {
                                className:
                                  "flex items-center gap-2 cursor-pointer select-none",
                                onClick: (X) => X.stopPropagation(),
                                children: [
                                  jsx("input", {
                                    type: "checkbox",
                                    checked: U,
                                    onChange: () => H(P.id),
                                    className:
                                      "w-4 h-4 accent-[#FF6900] cursor-pointer rounded",
                                  }),
                                  jsx("span", {
                                    className:
                                      "font-mono text-xs font-black text-[#FF6900]",
                                    children: P.id,
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className: "flex items-center gap-2",
                                children: [
                                  jsx("span", {
                                    className: cn(
                                      "text-[11px] font-extrabold",
                                      P.status === "settled"
                                        ? "text-emerald-700"
                                        : "text-amber-700",
                                    ),
                                    children:
                                      P.status === "settled"
                                        ? n
                                          ? "تمت التسوية"
                                          : "Settled"
                                        : n
                                          ? "معلق كمسودة"
                                          : "Pending",
                                  }),
                                  jsxs("div", {
                                    className: "relative",
                                    onClick: (X) => X.stopPropagation(),
                                    children: [
                                      jsx("button", {
                                        type: "button",
                                        onClick: (X) => {
                                          X.stopPropagation();
                                          const K = te === `grid-${P.id}`;
                                          ae(K ? null : `grid-${P.id}`);
                                        },
                                        className: cn(
                                          "w-[28px] h-[28px] rounded-[4px] flex items-center justify-center transition-all duration-150 cursor-pointer",
                                          te === `grid-${P.id}`
                                            ? "border border-[#FF6900] text-[#FF6900] bg-orange-50/40 shadow-2xs"
                                            : "border border-transparent hover:border-[#FF6900] text-slate-500 hover:text-[#FF6900] hover:bg-orange-50/20",
                                        ),
                                        title: n ? "خيارات" : "Options",
                                        children: jsx(EllipsisVertical, {
                                          size: 14,
                                        }),
                                      }),
                                      te === `grid-${P.id}` &&
                                        jsxs("div", {
                                          onClick: (X) => X.stopPropagation(),
                                          className: cn(
                                            "absolute z-50 top-8 bg-white border border-gray-200 rounded-[8px] shadow-xl py-1 min-w-[150px] w-max text-xs font-bold text-slate-700",
                                            n ? "left-0" : "right-0",
                                          ),
                                          children: [
                                            jsxs("button", {
                                              type: "button",
                                              onClick: () => ae(null),
                                              className:
                                                "w-full px-3 py-2 text-start hover:bg-slate-100 flex items-center gap-2.5 transition-colors cursor-pointer text-slate-700",
                                              children: [
                                                jsx(Eye, {
                                                  size: 14,
                                                  className: "text-sky-500",
                                                }),
                                                jsx("span", {
                                                  children: n ? "عرض" : "View",
                                                }),
                                              ],
                                            }),
                                            jsxs("button", {
                                              type: "button",
                                              onClick: () => ae(null),
                                              className:
                                                "w-full px-3 py-2 text-start hover:bg-slate-100 flex items-center gap-2.5 transition-colors cursor-pointer text-slate-700",
                                              children: [
                                                jsx(Pen, {
                                                  size: 14,
                                                  className: "text-[#FF6900]",
                                                }),
                                                jsx("span", {
                                                  children: n
                                                    ? "تعديل"
                                                    : "Edit",
                                                }),
                                              ],
                                            }),
                                            jsxs("button", {
                                              type: "button",
                                              onClick: () => ae(null),
                                              className:
                                                "w-full px-3 py-2 text-start hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer text-rose-600",
                                              children: [
                                                jsx(Trash2, {
                                                  size: 14,
                                                  className: "text-rose-500",
                                                }),
                                                jsx("span", {
                                                  children: n
                                                    ? "حذف"
                                                    : "Delete",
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
                            className: "space-y-2 mb-2",
                            children: [
                              jsxs("div", {
                                className: "flex justify-between text-xs",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-400 font-bold",
                                    children: n ? "التاريخ:" : "Date:",
                                  }),
                                  jsx("span", {
                                    className: "font-bold text-slate-700",
                                    children: P.date,
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className: "flex justify-between text-xs",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-400 font-bold",
                                    children: n ? "القائم بالجرد:" : "User:",
                                  }),
                                  jsx("span", {
                                    className: "font-bold text-slate-700",
                                    children: P.username,
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className:
                                  "flex justify-between text-xs pt-2 border-t border-slate-100",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-400 font-bold",
                                    children: n
                                      ? "قيمة الفروقات:"
                                      : "Differences:",
                                  }),
                                  jsxs("span", {
                                    className: cn(
                                      "font-black text-xs",
                                      P.diffValue > 0
                                        ? "text-emerald-700"
                                        : P.diffValue < 0
                                          ? "text-red-700"
                                          : "text-slate-600",
                                    ),
                                    children: [
                                      P.diffValue > 0 ? "+" : "",
                                      P.diffValue,
                                    ],
                                  }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      },
                      `grid-${P.id}`,
                    );
                  }),
                  q.length === 0 &&
                    jsx("div", {
                      className:
                        "col-span-full py-12 text-center text-slate-400 font-bold bg-white rounded-xl border border-gray-200",
                      children: n
                        ? "لا توجد بيانات مطابقة لمعايير البحث حالياً"
                        : "No inventory checks found matching search criteria",
                    }),
                ],
              }),
          jsxs("div", {
            className:
              "px-4 pt-[4px] pb-[0px] h-[34px] border-t border-black flex flex-col md:flex-row items-center justify-between gap-4 text-xs bg-slate-50/40 rounded-b-[5px] text-slate-600",
            children: [
              jsx("div", {
                className:
                  "flex items-center gap-1.5 text-slate-500 font-bold font-sans",
                children: n
                  ? jsxs(Fragment, {
                      children: [
                        jsx("span", { children: "عرض" }),
                        jsx("span", {
                          className:
                            "font-mono font-black bg-slate-200/50 border border-gray-300 px-2 py-0.5 rounded text-[#0a1945]",
                          children: q.length,
                        }),
                        jsx("span", { children: "من أصل" }),
                        jsx("span", {
                          className:
                            "font-mono font-black bg-orange-100/50 border border-orange-200 px-2 py-0.5 rounded text-[#f06424]",
                          children: C.length,
                        }),
                      ],
                    })
                  : jsxs(Fragment, {
                      children: [
                        jsx("span", { children: "Showing" }),
                        jsx("span", {
                          className:
                            "font-mono font-black bg-slate-200/50 border border-gray-300 px-2 py-0.5 rounded text-[#0a1945]",
                          children: q.length,
                        }),
                        jsx("span", { children: "of" }),
                        jsx("span", {
                          className:
                            "font-mono font-black bg-orange-100/50 border border-orange-200 px-2 py-0.5 rounded text-[#f06424]",
                          children: C.length,
                        }),
                      ],
                    }),
              }),
              jsxs("div", {
                className: "flex items-center gap-1 select-none",
                children: [
                  jsx("button", {
                    disabled: se === 1,
                    onClick: () => B((P) => Math.max(1, P - 1)),
                    className:
                      "p-1.5 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white text-slate-600 hover:border-orange-400 hover:text-orange-500 transition cursor-pointer",
                    children: n
                      ? jsx(ChevronRight, { size: 13, strokeWidth: 2.5 })
                      : jsx(ChevronLeft, { size: 13, strokeWidth: 2.5 }),
                  }),
                  jsx("div", {
                    className: "flex items-center gap-1",
                    children: Array.from({ length: N }, (P, U) => U + 1).map(
                      (P) => {
                        const U = P === se;
                        return P === 1 || P === N || Math.abs(P - se) <= 1
                          ? jsx(
                              "button",
                              {
                                onClick: () => B(P),
                                className: cn(
                                  "w-7 h-7 rounded-lg font-extrabold cursor-pointer text-[11px] flex items-center justify-center border font-mono transition",
                                  U
                                    ? "bg-[#0a1945] text-white border-[#0a1945]"
                                    : "bg-white text-slate-700 border-gray-300 hover:border-orange-400 hover:text-orange-500",
                                ),
                                children: P,
                              },
                              P,
                            )
                          : Math.abs(P - se) === 2
                            ? jsx(
                                "span",
                                {
                                  className: "px-1 text-slate-400",
                                  children: "...",
                                },
                                P,
                              )
                            : null;
                      },
                    ),
                  }),
                  jsx("button", {
                    disabled: se === N,
                    onClick: () => B((P) => Math.min(N, P + 1)),
                    className:
                      "p-1.5 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white text-slate-600 hover:border-orange-400 hover:text-orange-500 transition cursor-pointer",
                    children: n
                      ? jsx(ChevronLeft, { size: 13, strokeWidth: 2.5 })
                      : jsx(ChevronRight, { size: 13, strokeWidth: 2.5 }),
                  }),
                ],
              }),
              jsxs("div", {
                className:
                  "flex items-center gap-2 font-bold justify-center md:justify-end",
                children: [
                  jsxs("select", {
                    value: W,
                    onChange: (P) => {
                      (f(Number(P.target.value)), B(1));
                    },
                    className:
                      "bg-white border border-gray-300 text-slate-700 text-xs rounded-lg focus:ring-orange-500 focus:border-orange-500 block h-[26px] w-[45px] text-center outline-none cursor-pointer",
                    children: [
                      jsx("option", { value: "5", children: "5" }),
                      jsx("option", { value: "10", children: "10" }),
                      jsx("option", { value: "20", children: "20" }),
                      jsx("option", { value: "50", children: "50" }),
                    ],
                  }),
                  jsx("span", { children: n ? "لكل صفحة" : "per page" }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

export default InventoryCheckTab;
