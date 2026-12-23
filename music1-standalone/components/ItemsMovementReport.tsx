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
import { loadItemsMovementRows, onProductCanvasAuth } from "@/lib/api/productReports";

export default function ItemsMovementReport({ lang: t, params: a }) {
  const n = (a == null ? undefined : a.showCountsOnly) || false,
    o = (a == null ? undefined : a.hideBranchBalances) || false,
    [l, r] = React.useState(false),
    [i, p] = React.useState("table"),
    [x, j] = React.useState(""),
    [u, y] = React.useState(1),
    [g, w] = React.useState(10),
    [k, M] = React.useState(null),
    [F, c] = React.useState({ barcode: "", name: "", purchaseFreq: "" }),
    T = !!(F.barcode || F.name || F.purchaseFreq),
    se = () => {
      (c({ barcode: "", name: "", purchaseFreq: "" }), j(""), y(1));
    },
    B = (b) => {
      const he = _b(b, t);
      M(he);
    },
    W = React.useMemo(
      () =>
        !(a != null && a.branches) || !Array.isArray(a.branches)
          ? []
          : a.branches,
      [a == null ? undefined : a.branches],
    ),
    f = W.length === 0 || W.includes("كل الفروع") || W.includes("All Branches"),
    [D, setItemsRows] = React.useState([]);
  React.useEffect(() => {
    const stop = onProductCanvasAuth(() => {
      void loadItemsMovementRows({
        date_from: a?.fromDate,
        date_to: a?.toDate,
        supplier: a?.supplierId || a?.selectedSupplierId,
        season: a?.seasonId,
        product: a?.selectedProduct?.id,
      })
        .then((rows) => setItemsRows(rows))
        .catch((e) => console.error(e));
    });
    return stop;
  }, [a]);
  const Z = React.useMemo(() => {
      const fromApi = (D || [])
        .map((row) => row._branches || [])
        .flat();
      const uniq = new Map();
      for (const b of fromApi) {
        if (!b?.branch_id) continue;
        uniq.set(String(b.branch_id), {
          key: String(b.branch_id),
          nameAr: b.branch_name || b.branch_id,
          nameEn: b.branch_name || b.branch_id,
        });
      }
      if (uniq.size) {
        if (f) return Array.from(uniq.values());
        return Array.from(uniq.values()).filter(
          (b) => W.includes(b.nameAr) || W.includes(b.nameEn) || W.includes(b.key),
        );
      }
      if (f) return [];
      const names = (W || []).filter((he) => he && he !== "كل الفروع" && he !== "All Branches");
      return names.map((he) => ({ key: he, nameAr: he, nameEn: he }));
    }, [D, W, f]);
  const fe = React.useMemo(
      () =>
        D.filter((b) => {
          var he, v, S, E, I, re;
          return !(
            ((he = a == null ? undefined : a.suppliers) != null &&
              he.length &&
              !a.suppliers.includes("كل الموردين") &&
              !a.suppliers.includes("All Suppliers") &&
              !a.suppliers.includes(b.supplier)) ||
            ((v = a == null ? undefined : a.seasons) != null &&
              v.length &&
              !a.seasons.includes("كل المواسم") &&
              !a.seasons.includes("All Seasons") &&
              !a.seasons.includes(b.season)) ||
            ((S = a == null ? undefined : a.departments) != null &&
              S.length &&
              !a.departments.includes("كل الاقسام") &&
              !a.departments.includes("All Departments") &&
              !a.departments.includes(b.department)) ||
            ((E = a == null ? undefined : a.categories) != null &&
              E.length &&
              !a.categories.includes("كل المجموعات") &&
              !a.categories.includes("All Categories") &&
              !a.categories.includes(b.category)) ||
            ((I = a == null ? undefined : a.brands) != null &&
              I.length &&
              !a.brands.includes("كل البراندات") &&
              !a.brands.includes("All Brands") &&
              !a.brands.includes(b.brand)) ||
            ((re = a == null ? undefined : a.selectedProduct) != null &&
              re.barcode &&
              b.barcode !== a.selectedProduct.barcode)
          );
        }).map((b) => {
          const branchData = b.branchData || {};
          const balances = b.branchBalances || {};
          const cell = (key) => branchData[key] || null;
          const sumQty = (path) =>
            Z.reduce((total, col) => {
              const node = cell(col.key);
              const nested = path.split(".").reduce((acc, part) => (acc == null ? undefined : acc[part]), node);
              if (nested != null) return total + (Number(nested) || 0);
              // API rows: fall back to branchBalances[key] for balance qty
              if (path === "balance.qty") return total + (Number(balances[col.key]) || 0);
              return total;
            }, 0);
          const he = b.purchasedQty != null ? Number(b.purchasedQty) || 0 : sumQty("purchases.qty");
          const v = b.purchasedValue != null ? Number(b.purchasedValue) || 0 : sumQty("purchases.value");
          const S = b.returnQty != null ? Number(b.returnQty) || 0 : sumQty("purchaseReturns.qty");
          const E = sumQty("purchaseReturns.value");
          const I = b.soldQty != null ? Number(b.soldQty) || 0 : sumQty("netSales.qty");
          const re = b.soldValue != null ? Number(b.soldValue) || 0 : sumQty("netSales.value");
          const xe = b.balanceQty != null ? Number(b.balanceQty) || 0 : sumQty("balance.qty");
          const C = b.balanceValue != null ? Number(b.balanceValue) || 0 : sumQty("balance.value");
          const N = b.purchaseFreq != null ? Number(b.purchaseFreq) || 0 : sumQty("purchaseFreq");
          const q = { ...balances };
          for (const col of Z) {
            if (q[col.key] == null) q[col.key] = Number(cell(col.key)?.balance?.qty) || 0;
          }
          return {
            ...b,
            nameAr: b.nameAr || b.name || "",
            nameEn: b.nameEn || b.name || "",
            barcode: b.barcode || b.code || "",
            purchases: { qty: he, value: v },
            purchaseReturns: { qty: S, value: E },
            netSales: { qty: I, value: re },
            totalBalance: { qty: xe, value: C },
            branchData,
            branchBalances: q,
            supplier: b.supplier || b.supplierName || "",
            purchaseFreq: N,
          };
        }),
      [D, Z, a],
    ),
    V = React.useMemo(
      () =>
        fe.filter((b) => {
          if (x.trim()) {
            const he = x.trim().toLowerCase();
            if (!(
              b.barcode.toLowerCase().includes(he) ||
              b.nameAr.toLowerCase().includes(he) ||
              b.nameEn.toLowerCase().includes(he)
            ))
              return false;
          }
          if (
            F.barcode &&
            !b.barcode.toLowerCase().includes(F.barcode.trim().toLowerCase())
          )
            return false;
          if (F.name) {
            const he = F.name.trim().toLowerCase();
            if (!(
              (b.nameAr || "").toLowerCase().includes(he) ||
              (b.nameEn || "").toLowerCase().includes(he)
            ))
              return false;
          }
          return !(
            F.purchaseFreq &&
            !String(b.purchaseFreq !== undefined ? b.purchaseFreq : "")
              .toLowerCase()
              .includes(F.purchaseFreq.trim().toLowerCase())
          );
        }),
      [fe, x, F],
    ),
    te = Math.ceil(V.length / g) || 1,
    ae = V.slice((u - 1) * g, u * g),
    _ = React.useMemo(
      () =>
        V.reduce(
          (b, he) => {
            var v, S;
            return {
              qty:
                b.qty + (((v = he.purchases) == null ? undefined : v.qty) || 0),
              value:
                b.value +
                (((S = he.purchases) == null ? undefined : S.value) || 0),
            };
          },
          { qty: 0, value: 0 },
        ),
      [V],
    ),
    oe = React.useMemo(
      () =>
        V.reduce(
          (b, he) => {
            var v, S;
            return {
              qty:
                b.qty +
                (((v = he.purchaseReturns) == null ? undefined : v.qty) || 0),
              value:
                b.value +
                (((S = he.purchaseReturns) == null ? undefined : S.value) || 0),
            };
          },
          { qty: 0, value: 0 },
        ),
      [V],
    ),
    ne = React.useMemo(
      () =>
        V.reduce(
          (b, he) => {
            var v, S;
            return {
              qty:
                b.qty + (((v = he.netSales) == null ? undefined : v.qty) || 0),
              value:
                b.value +
                (((S = he.netSales) == null ? undefined : S.value) || 0),
            };
          },
          { qty: 0, value: 0 },
        ),
      [V],
    ),
    le = React.useMemo(
      () =>
        V.reduce(
          (b, he) => {
            var v, S;
            return {
              qty:
                b.qty +
                (((v = he.totalBalance) == null ? undefined : v.qty) || 0),
              value:
                b.value +
                (((S = he.totalBalance) == null ? undefined : S.value) || 0),
            };
          },
          { qty: 0, value: 0 },
        ),
      [V],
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
                    children: t === "ar" ? "المشتريات" : "Purchases",
                  }),
                  jsxs("div", {
                    className: "flex items-center gap-3",
                    children: [
                      jsxs("div", {
                        className: "flex flex-col leading-none",
                        children: [
                          jsx("span", {
                            className: "text-[13px] font-black text-slate-800",
                            children: _.qty.toLocaleString(),
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 mt-1",
                            children: t === "ar" ? "عدد" : "Count",
                          }),
                        ],
                      }),
                      !n &&
                        jsxs(Fragment, {
                          children: [
                            jsx("div", {
                              className: "w-[1px] h-6 bg-slate-200",
                            }),
                            jsxs("div", {
                              className: "flex flex-col leading-none",
                              children: [
                                jsx("span", {
                                  className:
                                    "text-[13px] font-black text-slate-800",
                                  children: _.value.toLocaleString(),
                                }),
                                jsx("span", {
                                  className:
                                    "text-[10px] font-bold text-slate-400 mt-1",
                                  children: t === "ar" ? "قيمه" : "Value",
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
                    children: t === "ar" ? "مردود مشتريات" : "Purchase Returns",
                  }),
                  jsxs("div", {
                    className: "flex items-center gap-3",
                    children: [
                      jsxs("div", {
                        className: "flex flex-col leading-none",
                        children: [
                          jsx("span", {
                            className: "text-[13px] font-black text-slate-800",
                            children: oe.qty.toLocaleString(),
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 mt-1",
                            children: t === "ar" ? "عدد" : "Count",
                          }),
                        ],
                      }),
                      !n &&
                        jsxs(Fragment, {
                          children: [
                            jsx("div", {
                              className: "w-[1px] h-6 bg-slate-200",
                            }),
                            jsxs("div", {
                              className: "flex flex-col leading-none",
                              children: [
                                jsx("span", {
                                  className:
                                    "text-[13px] font-black text-slate-800",
                                  children: oe.value.toLocaleString(),
                                }),
                                jsx("span", {
                                  className:
                                    "text-[10px] font-bold text-slate-400 mt-1",
                                  children: t === "ar" ? "قيمه" : "Value",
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
              "bg-white border border-gray-300 hover:border-orange-300 rounded-[12px] h-[84px] p-3 text-left rtl:text-right flex items-center gap-3 transition-all duration-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 cursor-pointer",
            children: [
              jsx("div", {
                className:
                  "w-10 h-10 bg-orange-50 text-orange-500 rounded-xl flex items-center justify-center shrink-0",
                children: jsx(ShoppingCart, { size: 20 }),
              }),
              jsxs("div", {
                className: "flex-1 min-w-0 flex flex-col justify-center mt-1",
                children: [
                  jsx("h4", {
                    className:
                      "text-[11px] font-semibold text-[#141313] mb-1.5 truncate",
                    children: t === "ar" ? "صافى مبيعات" : "Net Sales",
                  }),
                  jsxs("div", {
                    className: "flex items-center gap-3",
                    children: [
                      jsxs("div", {
                        className: "flex flex-col leading-none",
                        children: [
                          jsx("span", {
                            className: "text-[13px] font-black text-slate-800",
                            children: ne.qty.toLocaleString(),
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 mt-1",
                            children: t === "ar" ? "عدد" : "Count",
                          }),
                        ],
                      }),
                      !n &&
                        jsxs(Fragment, {
                          children: [
                            jsx("div", {
                              className: "w-[1px] h-6 bg-slate-200",
                            }),
                            jsxs("div", {
                              className: "flex flex-col leading-none",
                              children: [
                                jsx("span", {
                                  className:
                                    "text-[13px] font-black text-slate-800",
                                  children: ne.value.toLocaleString(),
                                }),
                                jsx("span", {
                                  className:
                                    "text-[10px] font-bold text-slate-400 mt-1",
                                  children: t === "ar" ? "قيمه" : "Value",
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
                    children: t === "ar" ? "رصيد حالى" : "Current Balance",
                  }),
                  jsxs("div", {
                    className: "flex items-center gap-3",
                    children: [
                      jsxs("div", {
                        className: "flex flex-col leading-none",
                        children: [
                          jsx("span", {
                            className: "text-[13px] font-black text-slate-800",
                            children: le.qty.toLocaleString(),
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 mt-1",
                            children: t === "ar" ? "عدد" : "Count",
                          }),
                        ],
                      }),
                      !n &&
                        jsxs(Fragment, {
                          children: [
                            jsx("div", {
                              className: "w-[1px] h-6 bg-slate-200",
                            }),
                            jsxs("div", {
                              className: "flex flex-col leading-none",
                              children: [
                                jsx("span", {
                                  className:
                                    "text-[13px] font-black text-slate-800",
                                  children: le.value.toLocaleString(),
                                }),
                                jsx("span", {
                                  className:
                                    "text-[10px] font-bold text-slate-400 mt-1",
                                  children: t === "ar" ? "قيمه" : "Value",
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
                  jsx(ExportDataButton, {
                    data: fe,
                    title:
                      t === "ar"
                        ? "تقرير حركة الأصناف"
                        : "Items Movement Report",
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
                      "w-[32px] h-[32px] flex items-center justify-center rounded-[8px] border transition cursor-pointer select-none shrink-0",
                      l
                        ? "bg-[#0a1945] text-white border-[#0a1945]"
                        : "bg-white text-orange-500 border-gray-300 hover:border-orange-400",
                    ),
                    title: t === "ar" ? "بحث متقدم" : "Advanced Search",
                    children: jsx(Filter, {
                      size: 14,
                      className: l ? "text-white" : "text-orange-500",
                    }),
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
                        onChange: (b) => j(b.target.value),
                        placeholder:
                          t === "ar"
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
                          className: "bg-[#FF6900] text-white font-extrabold",
                          children: [
                            jsx("th", {
                              rowSpan: 2,
                              className:
                                "p-2 border border-orange-600 text-center",
                              children: t === "ar" ? "باركود" : "Barcode",
                            }),
                            jsx("th", {
                              rowSpan: 2,
                              className:
                                "p-2 border border-orange-600 text-center min-w-[150px]",
                              children: t === "ar" ? "اسم الصنف" : "Item Name",
                            }),
                            jsx("th", {
                              colSpan: 2,
                              className:
                                "p-2 border border-orange-600 text-center",
                              children: t === "ar" ? "مشتريات" : "Purchases",
                            }),
                            jsx("th", {
                              colSpan: 2,
                              className:
                                "p-2 border border-orange-600 text-center",
                              children:
                                t === "ar"
                                  ? "مردود مشتريات"
                                  : "Purchase Returns",
                            }),
                            jsx("th", {
                              colSpan: 2,
                              className:
                                "p-2 border border-orange-600 text-center",
                              children:
                                t === "ar" ? "صافى مبيعات" : "Net Sales",
                            }),
                            !o &&
                              jsx("th", {
                                colSpan: Z.length,
                                className:
                                  "p-2 border border-orange-600 text-center",
                                children:
                                  t === "ar" ? "رصيد الافرع" : "Branch Balance",
                              }),
                            jsx("th", {
                              colSpan: 2,
                              className:
                                "p-2 border border-orange-600 text-center",
                              children:
                                t === "ar" ? "اجمالى الرصيد" : "Total Balance",
                            }),
                            jsx("th", {
                              rowSpan: 2,
                              className:
                                "p-2 border border-orange-600 text-center min-w-[80px]",
                              children:
                                t === "ar"
                                  ? "تكرار الشراء"
                                  : "Purchase Frequency",
                            }),
                          ],
                        }),
                        jsxs("tr", {
                          className:
                            "bg-[#FF6900] text-white font-bold border-b border-orange-600",
                          children: [
                            jsx("th", {
                              className:
                                "p-1 border border-orange-600 text-center w-16",
                              children: t === "ar" ? "عدد" : "Qty",
                            }),
                            jsx("th", {
                              className:
                                "p-1 border border-orange-600 text-center w-20",
                              children: t === "ar" ? "قيمه" : "Value",
                            }),
                            jsx("th", {
                              className:
                                "p-1 border border-orange-600 text-center w-16",
                              children: t === "ar" ? "عدد" : "Qty",
                            }),
                            jsx("th", {
                              className:
                                "p-1 border border-orange-600 text-center w-20",
                              children: t === "ar" ? "قيمه" : "Value",
                            }),
                            jsx("th", {
                              className:
                                "p-1 border border-orange-600 text-center w-16",
                              children: t === "ar" ? "عدد" : "Qty",
                            }),
                            jsx("th", {
                              className:
                                "p-1 border border-orange-600 text-center w-20",
                              children: t === "ar" ? "قيمه" : "Value",
                            }),
                            !o &&
                              Z.map((b) =>
                                jsx(
                                  "th",
                                  {
                                    className:
                                      "p-1 border border-orange-600 text-center min-w-[80px]",
                                    children: t === "ar" ? b.nameAr : b.nameEn,
                                  },
                                  b.key,
                                ),
                              ),
                            jsx("th", {
                              className:
                                "p-1 border border-orange-600 text-center w-16",
                              children: t === "ar" ? "عدد" : "Qty",
                            }),
                            jsx("th", {
                              className:
                                "p-1 border border-orange-600 text-center w-20",
                              children: t === "ar" ? "قيمه" : "Value",
                            }),
                          ],
                        }),
                        l &&
                          jsxs("tr", {
                            className:
                              "bg-white border-b border-gray-300 text-slate-700 animate-in fade-in slide-in-from-top-1 duration-150",
                            children: [
                              jsx("td", {
                                className:
                                  "p-[1.5px] border border-gray-300 h-[34px] w-28",
                                children: jsxs("div", {
                                  className:
                                    "relative flex items-center h-full w-full",
                                  children: [
                                    jsx("input", {
                                      type: "text",
                                      value: F.barcode,
                                      onChange: (b) => {
                                        (c((he) => ({
                                          ...he,
                                          barcode: b.target.value,
                                        })),
                                          y(1));
                                      },
                                      placeholder:
                                        t === "ar" ? "بحث..." : "Search...",
                                      className: cn(
                                        "w-full h-full text-xs px-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 font-mono placeholder:text-slate-400 placeholder:font-normal transition-colors text-center",
                                        T
                                          ? "rtl:pl-7 rtl:pr-2 ltr:pr-7 ltr:pl-2"
                                          : "rtl:pl-6 rtl:pr-2 ltr:pr-6 ltr:pl-2",
                                      ),
                                    }),
                                    T
                                      ? jsx("button", {
                                          type: "button",
                                          onClick: se,
                                          title:
                                            t === "ar"
                                              ? "مسح وإعادة ضبط فلاتر البحث"
                                              : "Reset all filters",
                                          className:
                                            "absolute rtl:left-1.5 rtl:right-auto ltr:right-1.5 ltr:left-auto top-1/2 -translate-y-1/2 text-red-500 hover:text-red-700 cursor-pointer p-0.5 rounded transition-colors",
                                          children: jsx(XIcon, {
                                            size: 14,
                                            className: "stroke-[2.5]",
                                          }),
                                        })
                                      : jsx(Search, {
                                          size: 12,
                                          className:
                                            "absolute rtl:left-1.5 rtl:right-auto ltr:right-1.5 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                        }),
                                  ],
                                }),
                              }),
                              jsx("td", {
                                className:
                                  "p-[1.5px] border border-gray-300 h-[34px] min-w-[150px]",
                                children: jsxs("div", {
                                  className:
                                    "relative flex items-center h-full w-full",
                                  children: [
                                    jsx("input", {
                                      type: "text",
                                      value: F.name,
                                      onChange: (b) => {
                                        (c((he) => ({
                                          ...he,
                                          name: b.target.value,
                                        })),
                                          y(1));
                                      },
                                      placeholder:
                                        t === "ar" ? "بحث..." : "Search...",
                                      className:
                                        "w-full h-full text-xs px-2 rtl:pl-6 rtl:pr-2 ltr:pr-6 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 placeholder:text-slate-400 placeholder:font-normal transition-colors text-right rtl:text-right",
                                    }),
                                    F.name
                                      ? jsx("button", {
                                          type: "button",
                                          onClick: () => {
                                            (c((b) => ({ ...b, name: "" })),
                                              y(1));
                                          },
                                          className:
                                            "absolute rtl:left-1.5 rtl:right-auto ltr:right-1.5 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500 cursor-pointer p-0.5",
                                          children: jsx(XIcon, {
                                            size: 12,
                                            className: "stroke-[2]",
                                          }),
                                        })
                                      : jsx(Search, {
                                          size: 12,
                                          className:
                                            "absolute rtl:left-1.5 rtl:right-auto ltr:right-1.5 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                        }),
                                  ],
                                }),
                              }),
                              jsx("td", {
                                colSpan: 2,
                                className:
                                  "p-[1.5px] border border-gray-300 h-[34px] bg-slate-50/40",
                              }),
                              jsx("td", {
                                colSpan: 2,
                                className:
                                  "p-[1.5px] border border-gray-300 h-[34px] bg-slate-50/40",
                              }),
                              jsx("td", {
                                colSpan: 2,
                                className:
                                  "p-[1.5px] border border-gray-300 h-[34px] bg-slate-50/40",
                              }),
                              !o &&
                                jsx("td", {
                                  colSpan: Z.length,
                                  className:
                                    "p-[1.5px] border border-gray-300 h-[34px] bg-slate-50/40",
                                }),
                              jsx("td", {
                                colSpan: 2,
                                className:
                                  "p-[1.5px] border border-gray-300 h-[34px] bg-slate-50/40",
                              }),
                              jsx("td", {
                                className:
                                  "p-[1.5px] border border-gray-300 h-[34px] min-w-[80px]",
                                children: jsxs("div", {
                                  className:
                                    "relative flex items-center h-full w-full",
                                  children: [
                                    jsx("input", {
                                      type: "text",
                                      value: F.purchaseFreq,
                                      onChange: (b) => {
                                        (c((he) => ({
                                          ...he,
                                          purchaseFreq: b.target.value,
                                        })),
                                          y(1));
                                      },
                                      placeholder:
                                        t === "ar" ? "بحث..." : "Search...",
                                      className:
                                        "w-full h-full text-xs px-2 rtl:pl-6 rtl:pr-2 ltr:pr-6 ltr:pl-2 bg-transparent border border-transparent focus:border-[#FF6900] focus:bg-white rounded-[3px] outline-none font-bold text-slate-700 placeholder:text-slate-400 placeholder:font-normal transition-colors text-center",
                                    }),
                                    F.purchaseFreq
                                      ? jsx("button", {
                                          type: "button",
                                          onClick: () => {
                                            (c((b) => ({
                                              ...b,
                                              purchaseFreq: "",
                                            })),
                                              y(1));
                                          },
                                          className:
                                            "absolute rtl:left-1.5 rtl:right-auto ltr:right-1.5 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500 cursor-pointer p-0.5",
                                          children: jsx(XIcon, {
                                            size: 12,
                                            className: "stroke-[2]",
                                          }),
                                        })
                                      : jsx(Search, {
                                          size: 12,
                                          className:
                                            "absolute rtl:left-1.5 rtl:right-auto ltr:right-1.5 ltr:left-auto top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                        }),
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
                        ae.map((b) =>
                          jsxs(
                            "tr",
                            {
                              className:
                                "h-[40px] hover:bg-orange-50/50 transition-colors group",
                              children: [
                                jsx("td", {
                                  className:
                                    "h-[40px] p-2 border border-gray-300 text-center font-mono text-[11px] text-slate-800 font-bold",
                                  children: jsx("button", {
                                    type: "button",
                                    onClick: () => B(b),
                                    className:
                                      "text-[#FF6900] hover:text-orange-700 hover:underline font-mono font-bold cursor-pointer transition-colors inline-block",
                                    title:
                                      t === "ar"
                                        ? "عرض بيانات الصنف"
                                        : "View product details",
                                    children: b.barcode,
                                  }),
                                }),
                                jsx("td", {
                                  className:
                                    "h-[40px] p-2 border border-gray-300 text-right font-bold text-slate-700",
                                  children: t === "ar" ? b.nameAr : b.nameEn,
                                }),
                                jsx("td", {
                                  className:
                                    "h-[40px] p-2 border border-gray-300 text-center font-black text-slate-800",
                                  children: b.purchases.qty,
                                }),
                                jsx("td", {
                                  className:
                                    "h-[40px] p-2 border border-gray-300 text-center font-black text-slate-800",
                                  children: n
                                    ? "-"
                                    : b.purchases.value.toLocaleString(),
                                }),
                                jsx("td", {
                                  className:
                                    "h-[40px] p-2 border border-gray-300 text-center font-black text-slate-800",
                                  children: b.purchaseReturns.qty,
                                }),
                                jsx("td", {
                                  className:
                                    "h-[40px] p-2 border border-gray-300 text-center font-black text-slate-800",
                                  children: n
                                    ? "-"
                                    : b.purchaseReturns.value.toLocaleString(),
                                }),
                                jsx("td", {
                                  className:
                                    "h-[40px] p-2 border border-gray-300 text-center font-black text-slate-800",
                                  children: b.netSales.qty,
                                }),
                                jsx("td", {
                                  className:
                                    "h-[40px] p-2 border border-gray-300 text-center font-black text-slate-800",
                                  children: n
                                    ? "-"
                                    : b.netSales.value.toLocaleString(),
                                }),
                                !o &&
                                  Z.map((he) =>
                                    jsx(
                                      "td",
                                      {
                                        className:
                                          "h-[40px] p-2 border border-gray-300 text-center font-black text-slate-800",
                                        children: b.branchBalances[he.key] ?? 0,
                                      },
                                      he.key,
                                    ),
                                  ),
                                jsx("td", {
                                  className:
                                    "h-[40px] p-2 border border-gray-300 text-center font-black text-slate-800",
                                  children: b.totalBalance.qty,
                                }),
                                jsx("td", {
                                  className:
                                    "h-[40px] p-2 border border-gray-300 text-center font-black text-slate-800",
                                  children: n
                                    ? "-"
                                    : b.totalBalance.value.toLocaleString(),
                                }),
                                jsx("td", {
                                  className:
                                    "h-[40px] p-2 border border-gray-300 text-center font-black text-slate-800",
                                  children:
                                    b.purchaseFreq !== undefined
                                      ? b.purchaseFreq
                                      : "-",
                                }),
                              ],
                            },
                            b.id,
                          ),
                        ),
                        ae.length === 0 &&
                          jsx("tr", {
                            children: jsx("td", {
                              colSpan: 11 + (o ? 0 : Z.length),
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
                  ae.map((b, he) =>
                    jsxs(
                      "div",
                      {
                        className:
                          "bg-white border border-gray-300 rounded-2xl p-4 shadow-xs hover:shadow-md hover:border-orange-200 transition-all",
                        children: [
                          jsx("div", {
                            className:
                              "flex items-center justify-between mb-3 border-b border-gray-300 pb-3",
                            children: jsxs("div", {
                              className: "flex items-center gap-2",
                              children: [
                                jsx("span", {
                                  className:
                                    "w-6 h-6 flex items-center justify-center rounded bg-slate-100 text-slate-500 font-bold text-xs",
                                  children: he + 1,
                                }),
                                jsx("button", {
                                  type: "button",
                                  onClick: () => B(b),
                                  className:
                                    "text-xs font-mono text-[#FF6900] hover:text-orange-700 hover:underline font-bold cursor-pointer transition-colors",
                                  title:
                                    t === "ar"
                                      ? "عرض بيانات الصنف"
                                      : "View product details",
                                  children: b.barcode,
                                }),
                              ],
                            }),
                          }),
                          jsx("h4", {
                            className:
                              "font-bold text-sm text-slate-800 mb-4 line-clamp-2",
                            children: t === "ar" ? b.nameAr : b.nameEn,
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
                                      t === "ar" ? "المشتريات" : "Purchases",
                                  }),
                                  jsxs("span", {
                                    className: "font-black text-slate-700",
                                    children: [
                                      b.purchases.qty,
                                      " ",
                                      n
                                        ? ""
                                        : `/ ${b.purchases.value.toLocaleString()}`,
                                    ],
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className:
                                  "flex justify-between items-center py-1 border-b border-gray-300",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-500 font-bold",
                                    children:
                                      t === "ar" ? "صافى مبيعات" : "Net Sales",
                                  }),
                                  jsxs("span", {
                                    className: "font-black text-emerald-600",
                                    children: [
                                      b.netSales.qty,
                                      " ",
                                      n
                                        ? ""
                                        : `/ ${b.netSales.value.toLocaleString()}`,
                                    ],
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className:
                                  "flex justify-between items-center py-1 border-b border-gray-300",
                                children: [
                                  jsx("span", {
                                    className: "text-slate-500 font-bold",
                                    children:
                                      t === "ar"
                                        ? "اجمالى الرصيد"
                                        : "Total Balance",
                                  }),
                                  jsxs("span", {
                                    className:
                                      "font-black text-orange-600 bg-orange-50 px-2 py-0.5 rounded",
                                    children: [
                                      b.totalBalance.qty,
                                      " ",
                                      n
                                        ? ""
                                        : `/ ${b.totalBalance.value.toLocaleString()}`,
                                    ],
                                  }),
                                ],
                              }),
                              !o &&
                                jsxs("div", {
                                  className: "py-1 border-b border-gray-300",
                                  children: [
                                    jsx("span", {
                                      className:
                                        "text-slate-500 font-bold block mb-1 text-[11px]",
                                      children:
                                        t === "ar"
                                          ? "رصيد الفروع:"
                                          : "Branch Balances:",
                                    }),
                                    jsx("div", {
                                      className: "flex flex-wrap gap-1.5",
                                      children: Z.map((v) =>
                                        jsxs(
                                          "span",
                                          {
                                            className:
                                              "bg-slate-100 px-2 py-0.5 rounded text-[11px] font-bold text-slate-700",
                                            children: [
                                              t === "ar" ? v.nameAr : v.nameEn,
                                              ": ",
                                              jsx("strong", {
                                                className: "text-[#FF6900]",
                                                children:
                                                  b.branchBalances[v.key] ?? 0,
                                              }),
                                            ],
                                          },
                                          v.key,
                                        ),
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
                                    children:
                                      t === "ar"
                                        ? "تكرار الشراء"
                                        : "Purchase Frequency",
                                  }),
                                  jsx("span", {
                                    className: "font-black text-slate-800",
                                    children:
                                      b.purchaseFreq !== undefined
                                        ? b.purchaseFreq
                                        : "-",
                                  }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      },
                      b.id,
                    ),
                  ),
                  ae.length === 0 &&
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
              "px-4 pt-[4px] pb-[0px] min-h-[44px] border-t border-black flex flex-col md:flex-row items-center justify-between gap-4 text-xs bg-slate-50/40 mt-auto rounded-b-[10px] text-slate-600",
            children: [
              jsxs("div", {
                className:
                  "flex items-center gap-1.5 text-slate-500 font-bold font-sans",
                style: { height: "36px", width: "680px" },
                children: [
                  jsx("span", { children: t === "ar" ? "عرض" : "Show" }),
                  jsx("select", {
                    value: g,
                    onChange: (b) => {
                      (w(Number(b.target.value)), y(1));
                    },
                    className:
                      "font-mono font-black bg-slate-200/50 border border-gray-300 rounded text-[#0a1945] outline-none focus:border-orange-400 cursor-pointer text-xs h-[27px] w-[37px] pt-0 pb-0 pr-[7px] pl-0",
                    children: [5, 10, 25, 50, 100].map((b) =>
                      jsx("option", { value: b, children: b }, b),
                    ),
                  }),
                  jsx("span", { children: t === "ar" ? "من أصل" : "of" }),
                  jsx("span", {
                    className:
                      "font-mono font-black bg-orange-100/50 border border-orange-200 px-2 py-0.5 rounded text-[#f06424] text-xs h-[24px] flex items-center justify-center",
                    children: V.length,
                  }),
                ],
              }),
              jsxs("div", {
                className: "flex items-center gap-1 select-none",
                dir: "ltr",
                style: { width: "287px", height: "36px" },
                children: [
                  jsx("button", {
                    onClick: () => y((b) => Math.max(1, b - 1)),
                    disabled: u === 1,
                    className:
                      "p-1 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white text-slate-600 hover:border-orange-400 hover:text-orange-500 transition cursor-pointer flex items-center justify-center w-7 h-[36px]",
                    style: { height: "36px" },
                    children: jsx(ChevronLeft, { size: 13, strokeWidth: 2.5 }),
                  }),
                  jsx("div", {
                    className: "flex items-center px-1 gap-1",
                    children: [...Array(te)].map((b, he) => {
                      const v = he + 1;
                      return v === 1 || v === te || (v >= u - 1 && v <= u + 1)
                        ? jsx(
                            "button",
                            {
                              onClick: () => y(v),
                              className: `w-7 h-7 rounded-lg flex items-center justify-center text-xs font-black font-mono transition-colors cursor-pointer border ${u === v ? "bg-[#0a1945] text-white border-[#0a1945]" : "bg-white text-[#0a1945] border-gray-300 hover:border-[#0a1945]"}`,
                              children: v,
                            },
                            v,
                          )
                        : v === u - 2 || v === u + 2
                          ? jsx(
                              "span",
                              {
                                className: "text-slate-400 px-1 text-xs",
                                children: "...",
                              },
                              v,
                            )
                          : null;
                    }),
                  }),
                  jsx("button", {
                    onClick: () => y((b) => Math.min(te, b + 1)),
                    disabled: u === te,
                    className:
                      "p-1 border border-gray-300 disabled:opacity-40 disabled:pointer-events-none rounded-lg bg-white text-slate-600 hover:border-orange-400 hover:text-orange-500 transition cursor-pointer flex items-center justify-center w-7 h-[36px]",
                    style: { height: "36px" },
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
