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
import {
  loadStudioBranchOptions,
  loadStudioSupplierNames,
  subscribeStudioOrgReady,
} from "../lib/studioOrgOptions";

export default function ItemsMovementParams({
  lang: t,
  products: a,
  onClose: n,
  onSubmit: o,
}) {
  const l = t === "ar",
    [r, i] = React.useState([]),
    [p, x] = React.useState([]),
    [j, u] = React.useState([]),
    [y, g] = React.useState([]),
    [w, k] = React.useState([]),
    [M, F] = React.useState([]),
    [c, T] = React.useState([]),
    [se, B] = React.useState([]),
    [W, f] = React.useState(false),
    [Z, D] = React.useState(""),
    [fe, V] = React.useState(false),
    [te, ae] = React.useState(null),
    _ = React.useRef(null),
    oe = new Date().toISOString().split("T")[0],
    [ne, le] = React.useState(false),
    [b, he] = React.useState(oe),
    [v, S] = React.useState(oe),
    [E, I] = React.useState(false),
    [re, xe] = React.useState(false),
    C = React.useMemo(() => [], []),
    N = React.useMemo(
      () =>
        a && a.length > 0
          ? [
              ...a.map((L, A) => ({
                id: L.id || `prod-${A}`,
                barcode: L.barcode || `622100${2e3 + A}`,
                model: L.code || L.model || `MOD-${100 + A}`,
                code: L.code || L.model || `MOD-${100 + A}`,
                nameAr: L.nameAr || L.name,
                name: L.name || L.nameAr,
                season: L.season || L.seasonName || L.season_name || "",
                supplier: L.supplier || L.supplierName || L.supplier_name || "",
                qty: L.qty ?? 120,
              })),
              ...C,
            ]
          : C,
      [a, C],
    ),
    q = (pe) =>
      Array.from(new Set((N || []).map((L) => L[pe]).filter(Boolean))),
    [Y, setBranchNames] = React.useState(["كل الفروع"]);
  React.useEffect(() => {
    const stop = subscribeStudioOrgReady(() => {
      void Promise.all([loadStudioBranchOptions(), loadStudioSupplierNames()])
        .then(([rows, suppliers]) => {
          setBranchNames(["كل الفروع", ...rows.filter((b) => b.id !== "all").map((b) => b.nameAr)]);
          if (suppliers?.length) window.__mahalySupplierNames = suppliers;
        })
        .catch((e) => console.error(e));
    });
    return stop;
  }, []);
  const 
    de = q("supplier"),
    z = q("department"),
    $ = q("season"),
    H = q("brand"),
    P = q("category"),
    U = q("subcategory"),
    X = q("location"),
    K = React.useMemo(() => {
      if (!te) return 0;
      const pe = te.qty ?? 120,
        L = {
          "فرع المسرح الرومانى": Math.round(pe * 0.45),
          "فرع الممر": Math.round(pe * 0.35),
          "فرع سعد زغلول": Math.max(
            0,
            pe - Math.round(pe * 0.45) - Math.round(pe * 0.35),
          ),
        };
      return r.includes("كل الفروع") || r.length === 0
        ? pe
        : r.reduce((A, Ne) => A + (L[Ne] || 0), 0);
    }, [te, r]),
    G = React.useMemo(() => {
      const pe = Z.trim().toLowerCase();
      return pe
        ? N.filter((L) => {
            const A = String(L.barcode || "").toLowerCase(),
              Ne = String(L.model || L.code || "").toLowerCase(),
              Ae = String(L.nameAr || "").toLowerCase(),
              O = String(L.name || "").toLowerCase(),
              ie = String(L.season || "").toLowerCase(),
              Me = String(L.supplier || "").toLowerCase();
            return (
              A.includes(pe) ||
              Ne.includes(pe) ||
              Ae.includes(pe) ||
              O.includes(pe) ||
              ie.includes(pe) ||
              Me.includes(pe)
            );
          })
        : [];
    }, [Z, N]);
  React.useEffect(() => {
    const pe = (L) => {
      _.current && !_.current.contains(L.target) && V(false);
    };
    return (
      document.addEventListener("mousedown", pe),
      () => document.removeEventListener("mousedown", pe)
    );
  }, []);
  const Pe = (pe) => {
      const L = pe.target.value;
      (D(L), L.trim().length > 0 ? V(true) : V(false));
    },
    be = (pe) => {
      (ae(pe), D(""), V(false), f(false));
    },
    me = () => {
      if (!(
        r.length > 0 ||
        p.length > 0 ||
        j.length > 0 ||
        y.length > 0 ||
        w.length > 0 ||
        M.length > 0 ||
        c.length > 0 ||
        se.length > 0 ||
        !!te
      )) {
        f(true);
        return;
      }
      (f(false),
        o({
          branches: r,
          suppliers: p,
          departments: j,
          seasons: y,
          brands: w,
          categories: M,
          subcategories: c,
          locations: se,
          showAllMovements: ne,
          fromDate: ne ? "" : b,
          toDate: ne ? "" : v,
          searchTerm: te ? (l && te.nameAr) || te.name : Z,
          selectedProduct: te,
          barcode: te == null ? undefined : te.barcode,
          model:
            (te == null ? undefined : te.model) ||
            (te == null ? undefined : te.code),
          currentBalance: K,
          showCountsOnly: E,
          hideBranchBalances: re,
        }));
    };
  return jsx("div", {
    className:
      "fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm",
    dir: l ? "rtl" : "ltr",
    children: jsxs(motion.div, {
      initial: { opacity: 0, scale: 0.95, y: 10 },
      animate: { opacity: 1, scale: 1, y: 0 },
      style: { borderRadius: "8px" },
      className:
        "bg-white rounded-[8px] shadow-2xl w-full max-w-4xl flex flex-col max-h-[96vh] overflow-visible my-auto",
      children: [
        jsxs("div", {
          className:
            "px-4 bg-[#FF6900] text-white flex items-center justify-between rounded-t-[8px] h-[56px] shrink-0",
          children: [
            jsxs("div", {
              className: "flex items-center gap-2.5",
              children: [
                jsx("div", {
                  className:
                    "w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center shrink-0",
                  children: jsx(Layers, { size: 18, className: "text-white" }),
                }),
                jsxs("div", {
                  children: [
                    jsx("h2", {
                      className:
                        "text-[14px] sm:text-[15px] font-black leading-tight",
                      children: l
                        ? "ادخل معاملات التقرير"
                        : "Enter Report Parameters",
                    }),
                    jsx("p", {
                      className:
                        "text-[11px] font-bold text-white/90 leading-tight",
                      children: l
                        ? "تقرير حركه الاصناف التجميعيه"
                        : "Items Movement Report",
                    }),
                  ],
                }),
              ],
            }),
            jsx("button", {
              onClick: n,
              className:
                "p-1.5 hover:bg-black/10 rounded-lg transition cursor-pointer",
              children: jsx(XIcon, { size: 18 }),
            }),
          ],
        }),
        jsxs("div", {
          className: "p-5 flex-1 overflow-visible",
          children: [
            jsx("div", {
              style: {
                borderRadius: "5px",
                marginBottom: "6px",
                marginTop: "-12px",
              },
              className:
                "h-[37px] px-3 bg-orange-50 border border-orange-100 rounded-[5px] flex items-center gap-3",
              children: jsxs("label", {
                className:
                  "flex items-center gap-2 cursor-pointer select-none group",
                children: [
                  jsxs("div", {
                    className: "relative flex items-center justify-center",
                    children: [
                      jsx("input", {
                        type: "checkbox",
                        checked: E,
                        onChange: (pe) => I(pe.target.checked),
                        className:
                          "peer appearance-none w-5 h-5 border-2 border-orange-300 rounded-[4px] checked:bg-orange-500 checked:border-orange-500 transition-all cursor-pointer",
                      }),
                      jsx(Check, {
                        size: 14,
                        className:
                          "absolute text-white scale-0 peer-checked:scale-100 transition-transform pointer-events-none",
                        strokeWidth: 4,
                      }),
                    ],
                  }),
                  jsx("span", {
                    className:
                      "text-[13px] font-black text-orange-900 group-hover:text-orange-700 transition-colors",
                    children: l
                      ? "عرض التقرير ب الاعداد فقط بدون قيم"
                      : "Show report with counts only without values",
                  }),
                ],
              }),
            }),
            jsx("div", {
              style: {
                borderRadius: "5px",
                paddingTop: "0px",
                marginBottom: "8px",
              },
              className:
                "h-[37px] px-3 bg-orange-50 border border-orange-100 rounded-[5px] flex items-center gap-3 pt-0",
              children: jsxs("label", {
                className:
                  "flex items-center gap-2 cursor-pointer select-none group",
                children: [
                  jsxs("div", {
                    className: "relative flex items-center justify-center",
                    children: [
                      jsx("input", {
                        type: "checkbox",
                        checked: re,
                        onChange: (pe) => xe(pe.target.checked),
                        className:
                          "peer appearance-none w-5 h-5 border-2 border-orange-300 rounded-[4px] checked:bg-orange-500 checked:border-orange-500 transition-all cursor-pointer",
                      }),
                      jsx(Check, {
                        size: 14,
                        className:
                          "absolute text-white scale-0 peer-checked:scale-100 transition-transform pointer-events-none",
                        strokeWidth: 4,
                      }),
                    ],
                  }),
                  jsx("span", {
                    className:
                      "text-[13px] font-black text-orange-900 group-hover:text-orange-700 transition-colors",
                    children: l
                      ? "عرض التقرير باجمالى الرصيد ( بدون ارصده الفروع )"
                      : "Show total balance only (without branch balances)",
                  }),
                ],
              }),
            }),
            jsx("div", {
              style: {
                borderRadius: "5px",
                height: "70px",
                paddingTop: "5px",
                paddingBottom: "0px",
              },
              className:
                "h-[70px] pt-[5px] pb-0 px-[10px] bg-slate-50 border border-gray-300 rounded-[5px] flex items-end",
              children: jsxs("div", {
                style: { marginTop: "-7px" },
                className:
                  "flex items-end w-full gap-[8px] sm:gap-[10px] pb-[7px] mt-[-7px]",
                children: [
                  jsx("div", {
                    className: "flex flex-col shrink-0",
                    children: jsxs("label", {
                      htmlFor: "showAllMovementsCheckbox",
                      style: {
                        borderRadius: "5px",
                        height: "58px",
                        width: "98px",
                        fontSize: "14px",
                      },
                      className: cn(
                        "px-2 border rounded-[5px] flex items-center justify-between cursor-pointer select-none transition-all relative",
                        ne
                          ? "border-[#FF6900] bg-orange-50/70 text-black font-black shadow-2xs"
                          : "bg-white border-gray-300 text-slate-700 font-bold hover:border-gray-400",
                      ),
                      children: [
                        jsx("input", {
                          type: "checkbox",
                          id: "showAllMovementsCheckbox",
                          checked: ne,
                          onChange: (pe) => le(pe.target.checked),
                          style: { marginTop: "-28px" },
                          className:
                            "w-4 h-4 text-[#FF6900] accent-[#FF6900] rounded-[3px] border-gray-300 focus:ring-orange-400 cursor-pointer shrink-0",
                        }),
                        jsxs("span", {
                          style: {
                            fontSize: "12px",
                            height: "46px",
                            width: "59.4688px",
                            paddingRight: "0px",
                            paddingLeft: "0px",
                            marginRight: "-4px",
                          },
                          className: cn(
                            "leading-tight flex flex-col justify-center transition-colors text-right rtl:text-right select-none",
                            ne
                              ? "text-black font-black"
                              : "text-slate-700 font-bold",
                          ),
                          children: [
                            jsx("span", {
                              children: l ? "عرض كافة" : "Show all",
                            }),
                            jsx("span", {
                              children: l ? "الحركات" : "movements",
                            }),
                          ],
                        }),
                      ],
                    }),
                  }),
                  jsxs("div", {
                    className: "flex items-end gap-[7px] shrink-0",
                    children: [
                      jsxs("div", {
                        className: "flex flex-col",
                        children: [
                          jsx("label", {
                            className: cn(
                              "text-xs font-bold mb-1 px-1 transition-colors",
                              ne ? "text-slate-400" : "text-slate-700",
                            ),
                            children: l ? "من تاريخ" : "From Date",
                          }),
                          jsx("input", {
                            type: "date",
                            value: b,
                            disabled: ne,
                            onChange: (pe) => he(pe.target.value),
                            style: {
                              borderRadius: "5px",
                              width: "120px",
                              marginRight: "-5px",
                            },
                            className: cn(
                              "h-[37px] border rounded-[5px] text-sm px-2 transition-all outline-none font-bold",
                              ne
                                ? "bg-slate-100 border-gray-200 text-slate-400 cursor-not-allowed opacity-75"
                                : "bg-white border-gray-300 text-slate-800 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 shadow-2xs",
                            ),
                          }),
                        ],
                      }),
                      jsxs("div", {
                        className: "flex flex-col",
                        children: [
                          jsx("label", {
                            className: cn(
                              "text-xs font-bold mb-1 px-1 transition-colors",
                              ne ? "text-slate-400" : "text-slate-700",
                            ),
                            children: l ? "الى تاريخ" : "To Date",
                          }),
                          jsx("input", {
                            type: "date",
                            value: v,
                            disabled: ne,
                            onChange: (pe) => S(pe.target.value),
                            style: { borderRadius: "5px", width: "120px" },
                            className: cn(
                              "h-[37px] border rounded-[5px] text-sm px-2 transition-all outline-none font-bold",
                              ne
                                ? "bg-slate-100 border-gray-200 text-slate-400 cursor-not-allowed opacity-75"
                                : "bg-white border-gray-300 text-slate-800 focus:border-orange-500 focus:ring-1 focus:ring-orange-500 shadow-2xs",
                            ),
                          }),
                        ],
                      }),
                    ],
                  }),
                  jsxs("div", {
                    className:
                      "flex-1 min-w-0 max-w-[80%] flex flex-col relative",
                    ref: _,
                    children: [
                      jsx("label", {
                        className: "text-xs font-bold text-slate-700 mb-1 px-1",
                        children: l
                          ? "اختر صنف معين"
                          : "Select a specific item",
                      }),
                      jsxs("div", {
                        className: "relative w-full",
                        children: [
                          jsx("div", {
                            className:
                              "absolute inset-y-0 flex items-center pointer-events-none text-slate-400",
                            style: { [l ? "right" : "left"]: "12px" },
                            children: jsx(Search, { size: 16 }),
                          }),
                          jsx("input", {
                            type: "text",
                            value: Z,
                            onChange: Pe,
                            onFocus: () => {
                              Z.trim().length > 0 && V(true);
                            },
                            placeholder: l
                              ? "بحث بالاسم او الكود او الباركود..."
                              : "Search by name, code or barcode...",
                            style: { borderRadius: "5px" },
                            className: cn(
                              "text-[11px] w-full h-[37px] bg-white border border-gray-300 rounded-[5px] text-sm transition-all outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 placeholder:text-slate-400 font-bold",
                              l ? "pr-10 pl-8" : "pl-10 pr-8",
                            ),
                          }),
                          Z.length > 0 &&
                            jsx("button", {
                              type: "button",
                              onClick: () => {
                                (D(""), V(false));
                              },
                              className:
                                "absolute inset-y-0 flex items-center text-slate-400 hover:text-slate-600 px-2 cursor-pointer",
                              style: { [l ? "left" : "right"]: "4px" },
                              children: jsx(XIcon, { size: 15 }),
                            }),
                        ],
                      }),
                      jsx(AnimatePresence, {
                        children:
                          fe &&
                          Z.trim().length > 0 &&
                          jsx(motion.div, {
                            initial: { opacity: 0, y: -4 },
                            animate: { opacity: 1, y: 0 },
                            exit: { opacity: 0, y: -4 },
                            transition: { duration: 0.12 },
                            className: cn(
                              "absolute top-full mt-1.5 z-50 bg-white border border-gray-300 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[260px] w-full md:w-[620px] max-w-[calc(100vw-50px)]",
                              l ? "right-0" : "left-0",
                            ),
                            children: jsx("div", {
                              className:
                                "overflow-x-auto overflow-y-auto flex-1",
                              children: jsxs("table", {
                                className:
                                  "w-full text-right rtl:text-right border-collapse text-xs",
                                children: [
                                  jsx("thead", {
                                    className:
                                      "bg-[#f8fafc] text-slate-600 font-bold border-b border-gray-200 sticky top-0 z-10 shadow-2xs",
                                    children: jsxs("tr", {
                                      children: [
                                        jsx("th", {
                                          className:
                                            "py-2.5 px-3 font-bold text-[11px] whitespace-nowrap",
                                          children: l
                                            ? "باركود الصنف"
                                            : "Barcode",
                                        }),
                                        jsx("th", {
                                          className:
                                            "py-2.5 px-3 font-bold text-[11px] whitespace-nowrap",
                                          children: l
                                            ? "موديل + اسم الصنف"
                                            : "Model + Name",
                                        }),
                                        jsx("th", {
                                          className:
                                            "py-2.5 px-3 font-bold text-[11px] whitespace-nowrap",
                                          children: l ? "الموسم" : "Season",
                                        }),
                                        jsx("th", {
                                          className:
                                            "py-2.5 px-3 font-bold text-[11px] whitespace-nowrap",
                                          children: l ? "المورد" : "Supplier",
                                        }),
                                      ],
                                    }),
                                  }),
                                  jsx("tbody", {
                                    className:
                                      "divide-y divide-gray-100 font-medium",
                                    children:
                                      G.length > 0
                                        ? G.map((pe) =>
                                            jsxs(
                                              "tr",
                                              {
                                                onClick: () => be(pe),
                                                className:
                                                  "hover:bg-orange-50/80 cursor-pointer transition-colors duration-100 group select-none",
                                                children: [
                                                  jsx("td", {
                                                    className:
                                                      "py-2.5 px-3 font-mono font-bold text-orange-600 whitespace-nowrap",
                                                    children: pe.barcode,
                                                  }),
                                                  jsxs("td", {
                                                    className:
                                                      "py-2.5 px-3 font-bold text-slate-800 group-hover:text-[#FF6900] whitespace-nowrap",
                                                    children: [
                                                      jsx("span", {
                                                        className:
                                                          "font-mono text-slate-500 font-medium",
                                                        children:
                                                          pe.model || pe.code,
                                                      }),
                                                      jsx("span", {
                                                        className:
                                                          "mx-1 text-slate-300",
                                                        children: "-",
                                                      }),
                                                      jsx("span", {
                                                        children: l
                                                          ? pe.nameAr || pe.name
                                                          : pe.name ||
                                                            pe.nameAr,
                                                      }),
                                                    ],
                                                  }),
                                                  jsx("td", {
                                                    className:
                                                      "py-2.5 px-3 text-slate-600 whitespace-nowrap",
                                                    children: pe.season,
                                                  }),
                                                  jsx("td", {
                                                    className:
                                                      "py-2.5 px-3 text-slate-600 whitespace-nowrap truncate max-w-[150px]",
                                                    children: pe.supplier,
                                                  }),
                                                ],
                                              },
                                              pe.id || pe.barcode,
                                            ),
                                          )
                                        : jsx("tr", {
                                            children: jsx("td", {
                                              colSpan: 4,
                                              className:
                                                "py-8 text-center text-xs font-bold text-slate-400",
                                              children: l
                                                ? "لا توجد أصناف مطابقة لمدخلات البحث"
                                                : "No matching items found",
                                            }),
                                          }),
                                  }),
                                ],
                              }),
                            }),
                          }),
                      }),
                    ],
                  }),
                ],
              }),
            }),
            jsx(AnimatePresence, {
              children:
                te &&
                jsx(motion.div, {
                  initial: { opacity: 0, y: -6 },
                  animate: { opacity: 1, y: 0 },
                  exit: { opacity: 0, y: -6 },
                  style: { paddingTop: "12px", borderRadius: "5px" },
                  className:
                    "mt-2.5 pt-[12px] pb-[10px] px-3.5 bg-[#f9f3ef] border border-orange-200/80 rounded-[5px] shadow-2xs overflow-hidden select-none",
                  children: jsxs("div", {
                    className: "flex items-center justify-between gap-2",
                    children: [
                      jsxs("div", {
                        className:
                          "grid grid-cols-6 gap-x-2 sm:gap-x-3 flex-1 min-w-0 text-right rtl:text-right",
                        children: [
                          jsxs("div", {
                            className: "flex flex-col min-w-0",
                            children: [
                              jsxs("div", {
                                className:
                                  "text-[11px] font-bold text-slate-500 whitespace-nowrap flex items-center gap-1",
                                children: [
                                  jsx(Package, {
                                    size: 13,
                                    className: "text-[#FF6900] shrink-0",
                                  }),
                                  jsx("span", {
                                    children: l ? "الصنف المختار" : "Selected",
                                  }),
                                ],
                              }),
                              jsx("div", {
                                className:
                                  "mt-[7px] text-[11px] sm:text-[12px] font-black text-slate-800 truncate",
                                title: l
                                  ? te.nameAr || te.name
                                  : te.name || te.nameAr,
                                children: l
                                  ? te.nameAr || te.name
                                  : te.name || te.nameAr,
                              }),
                            ],
                          }),
                          jsxs("div", {
                            className: "flex flex-col min-w-0",
                            children: [
                              jsx("span", {
                                className:
                                  "text-[11px] font-bold text-slate-500 whitespace-nowrap",
                                children: l ? "باركود" : "Barcode",
                              }),
                              jsx("div", {
                                className:
                                  "mt-[7px] text-[11px] sm:text-[12px] font-mono font-black text-orange-600 select-all whitespace-nowrap",
                                children: te.barcode,
                              }),
                            ],
                          }),
                          jsxs("div", {
                            className: "flex flex-col min-w-0",
                            children: [
                              jsx("span", {
                                className:
                                  "text-[11px] font-bold text-slate-500 whitespace-nowrap",
                                children: l ? "موديل + اسم" : "Model + Name",
                              }),
                              jsxs("div", {
                                className:
                                  "mt-[7px] text-[11px] sm:text-[12px] font-black text-slate-800 truncate whitespace-nowrap",
                                title: `${te.model || te.code} - ${l ? te.nameAr || te.name : te.name || te.nameAr}`,
                                children: [
                                  jsx("span", {
                                    className:
                                      "font-mono text-slate-500 font-medium",
                                    children: te.model || te.code,
                                  }),
                                  jsx("span", {
                                    className: "mx-1 text-slate-300",
                                    children: "-",
                                  }),
                                  jsx("span", {
                                    children: l
                                      ? te.nameAr || te.name
                                      : te.name || te.nameAr,
                                  }),
                                ],
                              }),
                            ],
                          }),
                          jsxs("div", {
                            className: "flex flex-col min-w-0",
                            children: [
                              jsx("span", {
                                className:
                                  "text-[11px] font-bold text-slate-500 whitespace-nowrap",
                                children: l ? "الموسم" : "Season",
                              }),
                              jsx("div", {
                                className:
                                  "mt-[7px] text-[11px] sm:text-[12px] font-bold text-slate-700 whitespace-nowrap truncate",
                                children: te.season,
                              }),
                            ],
                          }),
                          jsxs("div", {
                            className: "flex flex-col min-w-0",
                            children: [
                              jsx("span", {
                                className:
                                  "text-[11px] font-bold text-slate-500 whitespace-nowrap",
                                children: l ? "المورد" : "Supplier",
                              }),
                              jsx("div", {
                                className:
                                  "mt-[7px] text-[11px] sm:text-[12px] font-bold text-slate-700 truncate whitespace-nowrap",
                                title: te.supplier,
                                children: te.supplier,
                              }),
                            ],
                          }),
                          jsxs("div", {
                            className: "flex flex-col min-w-0",
                            children: [
                              jsx("span", {
                                className:
                                  "text-[11px] font-bold text-slate-500 whitespace-nowrap",
                                children: l
                                  ? "الرصيد الحالى"
                                  : "Current Balance",
                              }),
                              jsx("div", {
                                className: "mt-[7px] flex items-center",
                                children: jsxs("span", {
                                  className:
                                    "text-[11px] sm:text-[12px] font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-mono shadow-2xs whitespace-nowrap",
                                  children: [K, " ", l ? "قطعة" : "pcs"],
                                }),
                              }),
                            ],
                          }),
                        ],
                      }),
                      jsx("button", {
                        type: "button",
                        onClick: () => ae(null),
                        className:
                          "p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition cursor-pointer shrink-0 self-center",
                        title: l
                          ? "إلغاء الصنف المختار"
                          : "Clear Selected Item",
                        children: jsx(XIcon, { size: 16 }),
                      }),
                    ],
                  }),
                }),
            }),
            jsxs("div", {
              className:
                "mt-3.5 grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-3",
              children: [
                jsxs("div", {
                  className: "flex flex-col gap-3",
                  children: [
                    jsx(StudioFilterMultiSelect, {
                      label: l ? "اختر المورد" : "Select Supplier",
                      options: de,
                      selected: p,
                      onChange: (pe) => {
                        (x(pe), pe.length > 0 && f(false));
                      },
                      isAr: l,
                      triggerClassName: W
                        ? "!border-red-500 !ring-1 !ring-red-500 bg-red-50/20"
                        : "",
                    }),
                    jsx(StudioFilterMultiSelect, {
                      label: l ? "اختر الموسم" : "Select Season",
                      options: $,
                      selected: y,
                      onChange: (pe) => {
                        (g(pe), pe.length > 0 && f(false));
                      },
                      isAr: l,
                      triggerClassName: W
                        ? "!border-red-500 !ring-1 !ring-red-500 bg-red-50/20"
                        : "",
                    }),
                    jsx(StudioFilterMultiSelect, {
                      label: l ? "اختر مجموعة الصنف" : "Select Category",
                      options: P,
                      selected: M,
                      onChange: (pe) => {
                        (F(pe), pe.length > 0 && f(false));
                      },
                      isAr: l,
                      triggerClassName: W
                        ? "!border-red-500 !ring-1 !ring-red-500 bg-red-50/20"
                        : "",
                    }),
                    jsx(StudioFilterMultiSelect, {
                      label: l ? "اختر مكان الصنف" : "Select Location",
                      options: X,
                      selected: se,
                      onChange: (pe) => {
                        (B(pe), pe.length > 0 && f(false));
                      },
                      isAr: l,
                      triggerClassName: W
                        ? "!border-red-500 !ring-1 !ring-red-500 bg-red-50/20"
                        : "",
                    }),
                  ],
                }),
                jsxs("div", {
                  className: "flex flex-col gap-3",
                  children: [
                    jsx(StudioFilterMultiSelect, {
                      label: l
                        ? "اختر الفرع / المخزن"
                        : "Select Branch / Store",
                      options: Y,
                      selected: r,
                      onChange: (pe) => {
                        (i(pe), pe.length > 0 && f(false));
                      },
                      isAr: l,
                      triggerClassName: W
                        ? "!border-red-500 !ring-1 !ring-red-500 bg-red-50/20"
                        : "",
                    }),
                    jsx(StudioFilterMultiSelect, {
                      label: l ? "اختر القسم" : "Select Department",
                      options: z,
                      selected: j,
                      onChange: (pe) => {
                        (u(pe), pe.length > 0 && f(false));
                      },
                      isAr: l,
                      triggerClassName: W
                        ? "!border-red-500 !ring-1 !ring-red-500 bg-red-50/20"
                        : "",
                    }),
                    jsx(StudioFilterMultiSelect, {
                      label: l ? "اختر البراند" : "Select Brand",
                      options: H,
                      selected: w,
                      onChange: (pe) => {
                        (k(pe), pe.length > 0 && f(false));
                      },
                      isAr: l,
                      triggerClassName: W
                        ? "!border-red-500 !ring-1 !ring-red-500 bg-red-50/20"
                        : "",
                    }),
                    jsx(StudioFilterMultiSelect, {
                      label: l ? "اختر بند الصنف" : "Select Subcategory",
                      options: U,
                      selected: c,
                      onChange: (pe) => {
                        (T(pe), pe.length > 0 && f(false));
                      },
                      isAr: l,
                      triggerClassName: W
                        ? "!border-red-500 !ring-1 !ring-red-500 bg-red-50/20"
                        : "",
                    }),
                  ],
                }),
              ],
            }),
            jsx("p", {
              className: "text-[11px] text-slate-500 mt-3 text-center",
              children: l
                ? "سيتم جلب جميع الأصناف التي تتطابق مع الفلاتر المحددة. إذا لم تقم بتحديد خيارات في فلتر معين، سيتم تجاهله."
                : "All items matching the selected filters will be fetched. If no options are selected in a filter, it will be ignored.",
            }),
            W &&
              jsxs("div", {
                className:
                  "mt-2.5 flex items-center justify-center gap-1.5 text-red-600 font-bold text-xs animate-in fade-in slide-in-from-top-1 duration-150 bg-red-50/90 border border-red-200 py-1.5 px-3 rounded-[6px] max-w-fit mx-auto shadow-2xs",
                children: [
                  jsx(AlertCircle, {
                    size: 15,
                    className: "shrink-0 text-red-600 stroke-[2.5]",
                  }),
                  jsx("span", {
                    children: l
                      ? "من فضلك اختر احد المتغيرات على الاقل"
                      : "Please select at least one variable",
                  }),
                ],
              }),
          ],
        }),
        jsxs("div", {
          style: { height: "46px" },
          className:
            "px-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between h-[46px] rounded-b-[8px] shrink-0",
          children: [
            jsxs("button", {
              onClick: n,
              className:
                "flex items-center justify-center gap-1.5 px-5 h-[36px] border border-red-100 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[5px] text-[12px] font-bold transition cursor-pointer shadow-2xs active:scale-95",
              children: [
                jsx("span", {
                  children: l ? "الغاء ورجوع" : "Cancel & Return",
                }),
                l
                  ? jsx(ArrowLeft, { size: 14, className: "opacity-70" })
                  : jsx(ArrowRight, { size: 14, className: "opacity-70" }),
              ],
            }),
            jsx("button", {
              onClick: me,
              className:
                "px-8 h-[36px] bg-[#FF6900] hover:bg-[#e05d00] text-white font-black rounded-[6px] text-[12px] shadow-sm transition-colors flex items-center justify-center cursor-pointer active:scale-95",
              children: l ? "استعراض" : "Review",
            }),
          ],
        }),
      ],
    }),
  });
}
