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
  subscribeStudioOrgReady,
} from "../lib/studioOrgOptions";

export default function ItemMovementParams({
  lang: t,
  products: a,
  onClose: n,
  onSubmit: o,
}) {
  const l = t === "ar",
    [r, i] = React.useState(["كل الفروع"]),
    [p, x] = React.useState(""),
    [j, u] = React.useState(false),
    [y, g] = React.useState(null),
    w = React.useRef(null),
    k = new Date().toISOString().split("T")[0],
    [M, F] = React.useState(true),
    [c, T] = React.useState(k),
    [se, B] = React.useState(k),
    [W, setBranchNames] = React.useState(["كل الفروع"]);
  React.useEffect(() => {
    const stop = subscribeStudioOrgReady(() => {
      void loadStudioBranchOptions()
        .then((rows) => {
          const names = ["كل الفروع", ...rows.filter((b) => b.id !== "all").map((b) => b.nameAr)];
          setBranchNames(names);
        })
        .catch((e) => console.error(e));
    });
    return stop;
  }, []);
  const f = React.useMemo(() => [], []);
  const Z = React.useMemo(
      () =>
        a && a.length > 0
          ? [
              ...a.map((oe, ne) => ({
                id: oe.id || `prod-${ne}`,
                barcode: oe.barcode || oe.code || "",
                model: oe.code || oe.model || "",
                code: oe.code || oe.model || "",
                nameAr: oe.nameAr || oe.name || "",
                name: oe.name || oe.nameAr || "",
                season: oe.season || oe.seasonName || oe.season_name || "",
                supplier: oe.supplier || oe.supplierName || oe.supplier_name || "",
                qty: Number(oe.qty ?? oe.stock_qty ?? 0) || 0,
              })),
              ...f,
            ]
          : f,
      [a, f],
    );
  const D = React.useMemo(() => {
      if (!y) return 0;
      const _ = y.qty ?? 120;
      if (r.includes("كل الفروع") || r.length === 0) return _;
      return _;
    }, [y, r]),
    fe = React.useMemo(() => {
      const _ = p.trim().toLowerCase();
      return _
        ? Z.filter((oe) => {
            const ne = String(oe.barcode || "").toLowerCase(),
              le = String(oe.model || oe.code || "").toLowerCase(),
              b = String(oe.nameAr || "").toLowerCase(),
              he = String(oe.name || "").toLowerCase(),
              v = String(oe.season || "").toLowerCase(),
              S = String(oe.supplier || "").toLowerCase();
            return (
              ne.includes(_) ||
              le.includes(_) ||
              b.includes(_) ||
              he.includes(_) ||
              v.includes(_) ||
              S.includes(_)
            );
          })
        : [];
    }, [p, Z]);
  React.useEffect(() => {
    const _ = (oe) => {
      w.current && !w.current.contains(oe.target) && u(false);
    };
    return (
      document.addEventListener("mousedown", _),
      () => document.removeEventListener("mousedown", _)
    );
  }, []);
  const V = (_) => {
      const oe = _.target.value;
      (x(oe), oe.trim().length > 0 ? u(true) : u(false));
    },
    te = (_) => {
      (g(_), x(""), u(false));
    },
    ae = () => {
      o({
        branches: r,
        searchTerm: y ? (l && y.nameAr) || y.name : p,
        selectedProduct: y,
        barcode: y == null ? undefined : y.barcode,
        model:
          (y == null ? undefined : y.model) || (y == null ? undefined : y.code),
        currentBalance: D,
        showFullMovement: M,
        fromDate: M ? "" : c,
        toDate: M ? "" : se,
      });
    };
  return jsx("div", {
    className:
      "fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto",
    dir: l ? "rtl" : "ltr",
    children: jsxs(motion.div, {
      initial: { opacity: 0, scale: 0.95, y: 10 },
      animate: { opacity: 1, scale: 1, y: 0 },
      className:
        "bg-white rounded-[8px] shadow-2xl w-full max-w-4xl flex flex-col my-auto relative",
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
                  children: jsx(ArrowRightLeft, {
                    size: 18,
                    className: "text-white",
                  }),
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
                      children: l ? "تقرير حركه صنف" : "Item Movement Report",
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
        jsx("div", {
          className: "p-6 flex-1 overflow-visible",
          children: jsxs("div", {
            children: [
              jsxs("div", {
                className: "grid grid-cols-1 md:grid-cols-2 gap-4",
                children: [
                  jsxs("div", {
                    className:
                      "col-span-1 md:col-span-2 border border-gray-300 bg-slate-50/70 rounded-[5px] p-3.5 space-y-3",
                    children: [
                      jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [
                          jsx("input", {
                            type: "checkbox",
                            id: "showFullItemMovementCheckbox",
                            checked: M,
                            onChange: (_) => F(_.target.checked),
                            className:
                              "w-4 h-4 text-[#FF6900] accent-[#FF6900] rounded-[3px] border-gray-300 focus:ring-orange-400 cursor-pointer",
                          }),
                          jsx("label", {
                            htmlFor: "showFullItemMovementCheckbox",
                            className:
                              "text-xs font-black text-slate-800 cursor-pointer select-none -mt-[11px] mb-1",
                            style: { marginBottom: "4px", marginTop: "-11px" },
                            children: l
                              ? "عرض حركه الصنف كامله"
                              : "Show full item movement",
                          }),
                        ],
                      }),
                      jsxs("div", {
                        className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
                        children: [
                          jsxs("div", {
                            className: "flex flex-col space-y-1",
                            children: [
                              jsx("label", {
                                className:
                                  "text-xs font-bold text-slate-700 px-0.5",
                                children: l ? "من تاريخ" : "From Date",
                              }),
                              jsx("input", {
                                type: "date",
                                value: c,
                                disabled: M,
                                onChange: (_) => T(_.target.value),
                                className: cn(
                                  "w-full h-10 border rounded-[5px] text-xs font-bold px-3 transition-all outline-none",
                                  M
                                    ? "bg-slate-100 border-gray-200 text-slate-400 cursor-not-allowed opacity-75"
                                    : "bg-white border-gray-300 text-slate-800 focus:border-[#FF6900] cursor-pointer shadow-2xs",
                                ),
                              }),
                            ],
                          }),
                          jsxs("div", {
                            className: "flex flex-col space-y-1",
                            children: [
                              jsx("label", {
                                className:
                                  "text-xs font-bold text-slate-700 px-0.5",
                                children: l ? "الى تاريخ" : "To Date",
                              }),
                              jsx("input", {
                                type: "date",
                                value: se,
                                disabled: M,
                                onChange: (_) => B(_.target.value),
                                className: cn(
                                  "w-full h-10 border rounded-[5px] text-xs font-bold px-3 transition-all outline-none",
                                  M
                                    ? "bg-slate-100 border-gray-200 text-slate-400 cursor-not-allowed opacity-75"
                                    : "bg-white border-gray-300 text-slate-800 focus:border-[#FF6900] cursor-pointer shadow-2xs",
                                ),
                              }),
                            ],
                          }),
                        ],
                      }),
                    ],
                  }),
                  jsxs("div", {
                    className: "flex flex-col relative",
                    ref: w,
                    children: [
                      jsx("label", {
                        className:
                          "text-xs font-bold text-slate-700 mb-1.5 px-1",
                        children: l ? "بحث عن صنف" : "Search Item",
                      }),
                      jsxs("div", {
                        className: "relative",
                        children: [
                          jsx("div", {
                            className:
                              "absolute inset-y-0 flex items-center pointer-events-none text-slate-400",
                            style: { [l ? "right" : "left"]: "12px" },
                            children: jsx(Search, { size: 16 }),
                          }),
                          jsx("input", {
                            type: "text",
                            value: p,
                            onChange: V,
                            onFocus: () => {
                              p.trim().length > 0 && u(true);
                            },
                            placeholder: l
                              ? "بحث بالباركود او الموديل او الاسم او الموسم او المورد..."
                              : "Search by barcode, model, name, season or supplier...",
                            className: cn(
                              "w-full h-10 bg-white border border-gray-300 rounded-[5px] text-sm transition-all outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 placeholder:text-slate-400 font-medium",
                              l ? "pr-10 pl-8" : "pl-10 pr-8",
                            ),
                          }),
                          p.length > 0 &&
                            jsx("button", {
                              type: "button",
                              onClick: () => {
                                (x(""), u(false));
                              },
                              className:
                                "absolute inset-y-0 flex items-center text-slate-400 hover:text-slate-600 px-2 cursor-pointer",
                              style: { [l ? "left" : "right"]: "6px" },
                              children: jsx(XIcon, { size: 15 }),
                            }),
                        ],
                      }),
                      jsx(AnimatePresence, {
                        children:
                          j &&
                          p.trim().length > 0 &&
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
                                      fe.length > 0
                                        ? fe.map((_) =>
                                            jsxs(
                                              "tr",
                                              {
                                                onClick: () => te(_),
                                                className:
                                                  "hover:bg-orange-50/80 cursor-pointer transition-colors duration-100 group select-none",
                                                children: [
                                                  jsx("td", {
                                                    className:
                                                      "py-2.5 px-3 font-mono font-bold text-orange-600 whitespace-nowrap",
                                                    children: _.barcode,
                                                  }),
                                                  jsxs("td", {
                                                    className:
                                                      "py-2.5 px-3 font-bold text-slate-800 group-hover:text-[#FF6900] whitespace-nowrap",
                                                    children: [
                                                      jsx("span", {
                                                        className:
                                                          "font-mono text-slate-500 font-medium",
                                                        children:
                                                          _.model || _.code,
                                                      }),
                                                      jsx("span", {
                                                        className:
                                                          "mx-1 text-slate-300",
                                                        children: "-",
                                                      }),
                                                      jsx("span", {
                                                        children: l
                                                          ? _.nameAr || _.name
                                                          : _.name || _.nameAr,
                                                      }),
                                                    ],
                                                  }),
                                                  jsx("td", {
                                                    className:
                                                      "py-2.5 px-3 text-slate-600 whitespace-nowrap",
                                                    children: _.season,
                                                  }),
                                                  jsx("td", {
                                                    className:
                                                      "py-2.5 px-3 text-slate-600 whitespace-nowrap truncate max-w-[150px]",
                                                    children: _.supplier,
                                                  }),
                                                ],
                                              },
                                              _.id || _.barcode,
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
                  jsxs("div", {
                    className: "flex flex-col",
                    children: [
                      jsx("label", {
                        className:
                          "text-xs font-bold text-slate-700 mb-1.5 px-1 opacity-0 pointer-events-none hidden md:block",
                        children: "Branch",
                      }),
                      jsx(StudioFilterMultiSelect, {
                        label: l ? "كل الفروع" : "All Branches",
                        options: W,
                        selected: r,
                        onChange: i,
                        isAr: l,
                        triggerClassName: "h-[40px]",
                      }),
                    ],
                  }),
                ],
              }),
              y &&
                jsxs(motion.div, {
                  initial: { opacity: 0, y: -10 },
                  animate: { opacity: 1, y: 0 },
                  className:
                    "mt-6 p-4 bg-[#f9f3ef] border border-orange-200/80 rounded-[8px] shadow-xs text-[12px]",
                  children: [
                    jsxs("div", {
                      className:
                        "flex items-center justify-between pb-2 mb-3 border-b border-orange-200/50",
                      children: [
                        jsxs("div", {
                          className: "flex items-center gap-2",
                          children: [
                            jsx(Package, {
                              className: "w-4 h-4 text-[#FF6900]",
                            }),
                            jsx("span", {
                              className:
                                "text-[12px] font-black text-slate-800",
                              children: l
                                ? "بيانات الصنف المحدد"
                                : "Selected Item Details",
                            }),
                          ],
                        }),
                        jsx("button", {
                          type: "button",
                          onClick: () => g(null),
                          className:
                            "p-1 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition cursor-pointer",
                          title: l ? "إلغاء الصنف" : "Clear Item",
                          children: jsx(XIcon, { size: 15 }),
                        }),
                      ],
                    }),
                    jsxs("div", {
                      className:
                        "grid grid-cols-1 sm:grid-cols-3 gap-4 text-right rtl:text-right text-[12px]",
                      children: [
                        jsxs("div", {
                          className: "flex flex-col",
                          children: [
                            jsx("span", {
                              className:
                                "text-[12px] text-slate-500 font-bold mb-1 uppercase tracking-wider",
                              children: l ? "باركود الصنف" : "Barcode",
                            }),
                            jsx("span", {
                              className:
                                "text-[12px] font-black text-orange-600 font-mono select-all",
                              children: y.barcode,
                            }),
                          ],
                        }),
                        jsxs("div", {
                          className: "flex flex-col",
                          children: [
                            jsx("span", {
                              className:
                                "text-[12px] text-slate-500 font-bold mb-1 uppercase tracking-wider",
                              children: l
                                ? "موديل + اسم الصنف"
                                : "Model + Name",
                            }),
                            jsxs("span", {
                              className:
                                "text-[12px] font-black text-slate-800 truncate",
                              title: `${y.model || y.code} - ${l ? y.nameAr || y.name : y.name || y.nameAr}`,
                              children: [
                                jsx("span", {
                                  className: "font-mono text-slate-600",
                                  children: y.model || y.code,
                                }),
                                jsx("span", {
                                  className: "mx-1 text-slate-400",
                                  children: "-",
                                }),
                                jsx("span", {
                                  children: l
                                    ? y.nameAr || y.name
                                    : y.name || y.nameAr,
                                }),
                              ],
                            }),
                          ],
                        }),
                        jsxs("div", {
                          className: "flex flex-col",
                          children: [
                            jsx("span", {
                              className:
                                "text-[12px] text-slate-500 font-bold mb-1 uppercase tracking-wider",
                              children: l ? "الموسم" : "Season",
                            }),
                            jsx("span", {
                              className:
                                "text-[12px] font-black text-slate-800",
                              children: y.season,
                            }),
                          ],
                        }),
                        jsxs("div", {
                          className:
                            "flex flex-wrap items-center gap-4 sm:gap-5 col-span-1 sm:col-span-3 pt-2.5 mt-1 border-t border-orange-200/50 text-[12px]",
                          children: [
                            jsxs("div", {
                              className: "flex items-center gap-2",
                              children: [
                                jsx("span", {
                                  className:
                                    "text-[12px] text-slate-500 font-bold",
                                  children: l ? "مورد الصنف:" : "Supplier:",
                                }),
                                jsx("span", {
                                  className:
                                    "text-[12px] font-black text-slate-800",
                                  children: y.supplier,
                                }),
                              ],
                            }),
                            jsxs("div", {
                              className: "flex items-center gap-2",
                              children: [
                                jsx("span", {
                                  className:
                                    "text-[12px] text-slate-500 font-bold",
                                  children: l
                                    ? "الرصيد الحالي:"
                                    : "Current Balance:",
                                }),
                                jsxs("div", {
                                  className: "flex items-center gap-1.5",
                                  children: [
                                    jsxs("span", {
                                      className:
                                        "text-[12px] font-black font-mono text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200 shadow-2xs",
                                      children: [D, " ", l ? "قطعة" : "pcs"],
                                    }),
                                    jsx("span", {
                                      className:
                                        "text-[12px] font-medium text-slate-500",
                                      children: l
                                        ? `(${r.includes("كل الفروع") || r.length === 0 ? "كل الفروع" : r.join(" + ")})`
                                        : `(${r.includes("All Branches") || r.length === 0 ? "All Branches" : r.join(" + ")})`,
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
              jsx("p", {
                className: "text-xs text-slate-500 mt-4 text-center",
                children: l
                  ? "سيتم جلب جميع حركات الصنف التي تتطابق مع المعاملات المحددة. إذا لم تقم بتحديد خيارات، سيتم جلب كافة البيانات."
                  : "All item movements matching the selected parameters will be fetched.",
              }),
            ],
          }),
        }),
        jsxs("div", {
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
              onClick: ae,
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
