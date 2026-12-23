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

export default function BulkProductOfferCanvas({
  onClose: t,
  lang: a,
  products: n,
  settings: o,
  onSave: l,
  onSaveAndPrint: r,
}) {
  const i = a === "ar",
    p = () => {
      const z = new Date();
      return (z.setDate(z.getDate() + 30), z.toISOString().split("T")[0]);
    },
    [x, j] = React.useState(o.endDate || p()),
    [u, y] = React.useState(o.isPermanent ?? false),
    [g, w] = React.useState(true),
    [k, M] = React.useState(o.calcMethod || "percentage"),
    [F, c] = React.useState(o.modValue ? String(o.modValue) : "15"),
    [T, se] = React.useState(""),
    [B, W] = React.useState(null),
    [f, Z] = React.useState(null),
    [D, fe] = React.useState(false),
    V = React.useMemo(() => {
      const {
        suppliers: z = [],
        departments: $ = [],
        seasons: H = [],
        brands: P = [],
        groups: U = [],
        subcategories: X = [],
        locations: K = [],
        calcMethod: G = "percentage",
        modValue: Pe = 15,
      } = o;
      let be = n.filter((me) => {
        if (z.length > 0) {
          const pe = me.supplier || me.supplierAr || me.supplierName;
          if (pe && !z.includes(pe)) return false;
        }
        if ($.length > 0) {
          const pe = i
            ? me.division || me.department || me.categoryAr || me.category
            : me.divisionEn || me.departmentEn || me.categoryEn || me.category;
          if (pe && !$.includes(pe)) return false;
        }
        if (H.length > 0) {
          const pe = me.season || me.seasonAr;
          if (pe && !H.includes(pe)) return false;
        }
        if (P.length > 0) {
          const pe = me.brand || me.brandAr || me.brandEn;
          if (pe && !P.includes(pe)) return false;
        }
        if (U.length > 0) {
          const pe = me.group || me.groupAr || me.groupName;
          if (pe && !U.includes(pe)) return false;
        }
        if (X.length > 0) {
          const pe =
            me.subcategory ||
            me.subCategoryAr ||
            me.itemClassification ||
            me.itemType;
          if (pe && !X.includes(pe)) return false;
        }
        if (K.length > 0) {
          const pe = me.location || me.shelfLocation || me.warehouse;
          if (pe && !K.includes(pe)) return false;
        }
        return true;
      });
      return (
        be.length === 0 && (be = n.slice(0, 15)),
        be.map((me) => {
          const pe = me.salePrice ?? me.sellPrice ?? me.price ?? 0,
            L =
              typeof me.quantity == "number"
                ? me.quantity
                : typeof me.stock == "number"
                  ? me.stock
                  : typeof me.balance == "number"
                    ? me.balance
                    : 25;
          let A = 0;
          G === "percentage" ? (A = (pe * Pe) / 100) : (A = Pe);
          let Ne = pe - A;
          Ne < 0 && (Ne = 0);
          const Ae = A * (L || 1);
          return {
            id: me.id || Date.now().toString() + Math.random(),
            code: me.code || me.sku || "",
            barcode: me.barcode || "",
            nameAr: me.nameAr || me.name || "",
            nameEn: me.nameEn || me.name || "",
            category: i
              ? me.categoryAr || me.category
              : me.categoryEn || me.category,
            unit: i
              ? me.unitAr || me.unit || "قطعة"
              : me.unitEn || me.unit || "Piece",
            stock: L,
            oldPrice: pe,
            calcMethod: G,
            modValue: Pe,
            calculatedModAmount: A,
            newPrice: Ne,
            totalOfferValue: Ae,
          };
        })
      );
    }, [n, o, i]),
    [te, ae] = React.useState(V),
    [_, oe] = React.useState(null),
    [ne, le] = React.useState({ modValue: "", calcMethod: "percentage" }),
    b = React.useRef(null),
    he = React.useRef(null),
    v = React.useMemo(() => {
      if (!T) return [];
      const z = T.toLowerCase().trim();
      return n
        .filter(
          ($) =>
            ($.nameAr && $.nameAr.toLowerCase().includes(z)) ||
            ($.nameEn && $.nameEn.toLowerCase().includes(z)) ||
            ($.name && $.name.toLowerCase().includes(z)) ||
            ($.barcode && $.barcode.toLowerCase().includes(z)) ||
            ($.code && $.code.toLowerCase().includes(z)),
        )
        .slice(0, 8);
    }, [T, n]),
    S = (z, $) => {
      const H = z.salePrice ?? z.sellPrice ?? z.price ?? 0,
        P =
          typeof z.quantity == "number"
            ? z.quantity
            : typeof z.stock == "number"
              ? z.stock
              : typeof z.balance == "number"
                ? z.balance
                : 25;
      let U = 0;
      k === "percentage" ? (U = (H * $) / 100) : (U = $);
      let X = H - U;
      X < 0 && (X = 0);
      const K = U * (P || 1),
        G = {
          id: z.id || Date.now().toString(),
          code: z.code || z.sku || "",
          barcode: z.barcode || "",
          nameAr: z.nameAr || z.name || "",
          nameEn: z.nameEn || z.name || "",
          category: i ? z.categoryAr || z.category : z.categoryEn || z.category,
          unit: i
            ? z.unitAr || z.unit || "قطعة"
            : z.unitEn || z.unit || "Piece",
          stock: P,
          oldPrice: H,
          calcMethod: k,
          modValue: $,
          calculatedModAmount: U,
          newPrice: X,
          totalOfferValue: K,
        };
      (ae((Pe) => {
        const be = Pe.findIndex((me) => me.id === G.id);
        if (be >= 0) {
          const me = [...Pe];
          return ((me[be] = G), me);
        }
        return [G, ...Pe];
      }),
        se(""),
        W(null),
        fe(false),
        g || c(""),
        setTimeout(() => {
          b.current && b.current.focus();
        }, 50));
    },
    E = (z) => {
      if ((fe(false), g)) {
        const $ = parseFloat(F) || 0;
        if ($ > 0) {
          S(z, $);
          return;
        }
      }
      (W(z),
        se(i ? z.nameAr || z.name : z.nameEn || z.name),
        setTimeout(() => {
          he.current && (he.current.focus(), he.current.select());
        }, 50));
    },
    I = (z) => {
      if (z.key === "Enter") {
        z.preventDefault();
        const $ = parseFloat(F) || 0;
        B && $ > 0 && S(B, $);
      }
    },
    re = (z) => {
      z.key === "Enter" && (z.preventDefault(), v.length > 0 && E(v[0]));
    },
    xe = (z) => {
      ae(($) => $.filter((H) => H.id !== z));
    },
    C = (z) => {
      (oe(z), le({ modValue: String(z.modValue), calcMethod: z.calcMethod }));
    },
    N = () => {
      if (!_) return;
      const z = parseFloat(ne.modValue) || 0,
        $ = _.oldPrice,
        H = _.stock || 1;
      let P = 0;
      ne.calcMethod === "percentage" ? (P = ($ * z) / 100) : (P = z);
      let U = $ - P;
      U < 0 && (U = 0);
      const X = P * H;
      (ae((K) =>
        K.map((G) =>
          G.id === _.id
            ? {
                ...G,
                calcMethod: ne.calcMethod,
                modValue: z,
                calculatedModAmount: P,
                newPrice: U,
                totalOfferValue: X,
              }
            : G,
        ),
      ),
        oe(null));
    },
    q = React.useMemo(
      () =>
        te.reduce(
          (z, $) =>
            z + ($.totalOfferValue || $.calculatedModAmount * ($.stock || 1)),
          0,
        ),
      [te],
    ),
    Y = () => {
      l(te, { endDate: u ? null : x, isPermanent: u, totalOfferValue: q });
    },
    de = () => {
      r(te, { endDate: u ? null : x, isPermanent: u, totalOfferValue: q });
    };
  return jsx("div", {
    className:
      "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-2 sm:p-4 overflow-hidden",
    children: jsxs("div", {
      className:
        "w-full max-w-5xl h-[90vh] sm:h-[92vh] max-h-[92vh] min-h-[90vh] sm:min-h-[92vh] bg-white rounded-xl shadow-2xl border border-gray-300 overflow-hidden flex flex-col font-sans",
      dir: i ? "rtl" : "ltr",
      children: [
        jsxs("div", {
          className:
            "bg-[#FF6900] h-[46px] min-h-[46px] max-h-[46px] px-4 flex items-center justify-between text-white shrink-0 select-none",
          children: [
            jsxs("div", {
              className: "flex items-center gap-2",
              children: [
                jsx(Tag, { size: 18, className: "stroke-[2.5]" }),
                jsx("h3", {
                  className: "font-black text-sm tracking-wide",
                  children: i
                    ? "انشاء عرض مجمع على الاصناف"
                    : "Create Bulk Product Offer",
                }),
              ],
            }),
            jsx("button", {
              type: "button",
              onClick: t,
              className:
                "w-7 h-7 rounded-full flex items-center justify-center hover:bg-black/15 transition cursor-pointer",
              children: jsx(XIcon, { size: 17 }),
            }),
          ],
        }),
        jsx("div", {
          className:
            "bg-slate-50 border-b border-gray-300 p-3 sm:px-4 sm:py-3 shrink-0",
          children: jsxs("div", {
            className:
              "flex flex-col sm:flex-row items-stretch sm:items-end gap-3 w-full",
            children: [
              jsxs("div", {
                className: "w-full sm:w-[220px] shrink-0",
                children: [
                  jsxs("div", {
                    className: "flex items-center justify-between mb-1",
                    children: [
                      jsxs("label", {
                        className:
                          "text-[11px] font-bold text-slate-700 flex items-center gap-1",
                        children: [
                          jsx(Calendar, {
                            size: 13,
                            className: "text-[#FF6900]",
                          }),
                          jsx("span", {
                            children: i ? "العرض ساري إلى :" : "Valid Until:",
                          }),
                        ],
                      }),
                      jsxs("label", {
                        className:
                          "flex items-center gap-1 cursor-pointer select-none text-[11px] font-bold text-slate-700 hover:text-[#FF6900] transition",
                        children: [
                          jsx("input", {
                            type: "checkbox",
                            checked: u,
                            onChange: (z) => y(z.target.checked),
                            className:
                              "w-3.5 h-3.5 accent-[#FF6900] rounded cursor-pointer",
                          }),
                          jsx("span", { children: i ? "دائم" : "Permanent" }),
                        ],
                      }),
                    ],
                  }),
                  jsx("input", {
                    type: "date",
                    disabled: u,
                    value: x,
                    onChange: (z) => j(z.target.value),
                    className: cn(
                      "w-full border border-gray-300 rounded-[5px] h-[34px] px-2.5 text-xs font-bold outline-none transition-colors",
                      u
                        ? "bg-slate-100 text-slate-400 cursor-not-allowed border-gray-200"
                        : "bg-white text-slate-800 focus:border-[#FF6900]",
                    ),
                  }),
                ],
              }),
              jsxs("div", {
                className: "w-full sm:w-[155px] shrink-0",
                children: [
                  jsx("label", {
                    className:
                      "block text-[11px] font-bold text-slate-700 mb-1",
                    children: i ? "طريقة احتساب العرض" : "Calculation Method",
                  }),
                  jsxs("select", {
                    value: k,
                    onChange: (z) => M(z.target.value),
                    className:
                      "w-full bg-white border border-gray-300 rounded-[5px] h-[34px] px-2 text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] cursor-pointer",
                    children: [
                      jsx("option", {
                        value: "percentage",
                        children: i ? "نسبة مئوية (%)" : "Percentage (%)",
                      }),
                      jsx("option", {
                        value: "value",
                        children: i ? "قيمة نقدية ثابتة" : "Fixed Cash Value",
                      }),
                    ],
                  }),
                ],
              }),
              jsxs("div", {
                className: "w-full flex-1 min-w-[240px] relative",
                children: [
                  jsxs("div", {
                    className: "flex items-center justify-between mb-1",
                    children: [
                      jsx("label", {
                        className: "text-[11px] font-bold text-slate-700",
                        children: i ? "بحث بالاسم أو الباركود" : "Search Item",
                      }),
                      jsxs("label", {
                        className:
                          "flex items-center gap-1 cursor-pointer select-none text-[11px] font-bold text-slate-700 hover:text-[#FF6900] transition",
                        children: [
                          jsx("input", {
                            type: "checkbox",
                            checked: g,
                            onChange: (z) => {
                              const $ = z.target.checked;
                              (w($), $ || c(""));
                            },
                            className:
                              "w-3.5 h-3.5 accent-[#FF6900] rounded cursor-pointer",
                          }),
                          jsx("span", {
                            children: i
                              ? "تثبيت قيمة العرض"
                              : "Lock Offer Value",
                          }),
                        ],
                      }),
                    ],
                  }),
                  jsxs("div", {
                    className: "relative",
                    children: [
                      jsx("input", {
                        ref: b,
                        type: "text",
                        value: T,
                        onChange: (z) => {
                          (se(z.target.value), fe(true));
                        },
                        onKeyDown: re,
                        onFocus: () => fe(true),
                        placeholder: i
                          ? "اكتب اسم الصنف أو الباركود لإضافته..."
                          : "Type item name or barcode to add...",
                        className:
                          "w-full bg-white border border-gray-300 rounded-[5px] h-[34px] rtl:pl-8 rtl:pr-8 ltr:pr-8 ltr:pl-8 text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900]",
                      }),
                      jsx(Search, {
                        size: 14,
                        className:
                          "absolute top-2.5 rtl:right-2.5 ltr:left-2.5 text-slate-400",
                      }),
                      T &&
                        jsx("button", {
                          type: "button",
                          onClick: () => {
                            (se(""), W(null));
                          },
                          className:
                            "absolute top-2.5 rtl:left-2.5 ltr:right-2.5 text-slate-400 hover:text-red-500",
                          children: jsx(XIcon, { size: 14 }),
                        }),
                    ],
                  }),
                  D &&
                    v.length > 0 &&
                    jsx("div", {
                      className:
                        "absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-[8px] shadow-xl max-h-56 overflow-y-auto",
                      children: v.map((z) => {
                        const $ = z.salePrice ?? z.sellPrice ?? z.price ?? 0,
                          H =
                            typeof z.quantity == "number"
                              ? z.quantity
                              : (z.stock ?? 25);
                        return jsxs(
                          "div",
                          {
                            onClick: () => E(z),
                            className:
                              "p-2 border-b border-gray-100 hover:bg-orange-50 cursor-pointer flex items-center justify-between text-xs",
                            children: [
                              jsxs("div", {
                                children: [
                                  jsx("div", {
                                    className: "font-bold text-slate-800",
                                    children: i
                                      ? z.nameAr || z.name
                                      : z.nameEn || z.name,
                                  }),
                                  jsxs("div", {
                                    className:
                                      "text-[10px] text-slate-400 font-mono flex items-center gap-2",
                                    children: [
                                      jsxs("span", {
                                        className: "flex items-center gap-0.5",
                                        children: [
                                          jsx(Barcode, { size: 11 }),
                                          z.barcode || z.code || "بدون باركود",
                                        ],
                                      }),
                                      jsx("span", { children: "•" }),
                                      jsx("span", {
                                        children: i
                                          ? `الرصيد: ${H}`
                                          : `Stock: ${H}`,
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className:
                                  "font-mono font-black text-[#FF6900]",
                                children: [
                                  $.toFixed(2),
                                  " ",
                                  i ? "ج.م" : "EGP",
                                ],
                              }),
                            ],
                          },
                          z.id,
                        );
                      }),
                    }),
                ],
              }),
              jsxs("div", {
                className: "w-full sm:w-[85px] shrink-0",
                children: [
                  jsx("label", {
                    className:
                      "block text-[11px] font-bold text-slate-700 mb-1 text-center",
                    children: i ? "قيمة العرض" : "Offer Val",
                  }),
                  jsx("input", {
                    ref: he,
                    type: "number",
                    min: "0",
                    step: "any",
                    value: F,
                    onChange: (z) => c(z.target.value),
                    onKeyDown: I,
                    placeholder: "0",
                    className:
                      "w-full bg-white border border-gray-300 rounded-[5px] h-[34px] px-1 text-xs font-black text-slate-800 outline-none focus:border-[#FF6900] text-center placeholder:text-slate-400 placeholder:font-bold",
                  }),
                ],
              }),
            ],
          }),
        }),
        jsx("div", {
          className: "flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 bg-white",
          onClick: () => Z(null),
          children:
            te.length === 0
              ? jsxs("div", {
                  className:
                    "flex flex-col items-center justify-center h-full min-h-[220px] border-2 border-dashed border-gray-200 rounded-xl text-slate-400 bg-slate-50/50",
                  children: [
                    jsx(Tag, {
                      size: 40,
                      className: "mb-2 text-slate-300 stroke-[1.5]",
                    }),
                    jsx("p", {
                      className: "text-xs font-bold text-slate-600",
                      children: i
                        ? "لم يتم العثور على أصناف مطابقة للفلاتر المختارة"
                        : "No items matched the selected filters",
                    }),
                    jsx("p", {
                      className: "text-[11px] text-slate-400 mt-1",
                      children: i
                        ? "يمكنك البحث عن أصناف وإضافتها مباشرة من شريط البحث أعلاه"
                        : "You can search and add items directly using the search bar above",
                    }),
                  ],
                })
              : jsxs(Fragment, {
                  children: [
                    jsx("div", {
                      className:
                        "hidden sm:block border border-gray-200 rounded-lg overflow-hidden shadow-xs",
                      children: jsxs("table", {
                        className:
                          "w-full text-xs text-left rtl:text-right border-collapse",
                        children: [
                          jsx("thead", {
                            className:
                              "bg-[#FF6900] text-white font-bold select-none sticky top-0 z-10",
                            children: jsxs("tr", {
                              className: "h-[38px]",
                              children: [
                                jsx("th", {
                                  className: "py-2 px-3 text-center",
                                  children: i ? "باركود الصنف" : "Barcode",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3",
                                  children: i ? "اسم الصنف" : "Item Name",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3 text-center",
                                  children: i
                                    ? "رصيده بالفروع"
                                    : "Branch Stock",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3 text-center",
                                  children: i ? "سعر البيع" : "Selling Price",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3 text-center",
                                  children: i ? "قيمة العرض" : "Offer Value",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3 text-center",
                                  children: i ? "سعر العرض" : "Offer Price",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3 text-center",
                                  children: i
                                    ? "إجمالي قيمة العرض"
                                    : "Total Offer Value",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3 text-center w-[75px]",
                                  children: i ? "الإجراءات" : "Actions",
                                }),
                              ],
                            }),
                          }),
                          jsx("tbody", {
                            className: "divide-y divide-gray-200 bg-white",
                            children: te.map((z) =>
                              jsxs(
                                "tr",
                                {
                                  className:
                                    "hover:bg-orange-50/20 transition h-[40px]",
                                  children: [
                                    jsx("td", {
                                      className:
                                        "py-2 px-3 text-center font-mono text-slate-600 font-bold",
                                      children: z.barcode || "—",
                                    }),
                                    jsx("td", {
                                      className:
                                        "py-2 px-3 font-bold text-slate-800",
                                      children: i ? z.nameAr : z.nameEn,
                                    }),
                                    jsx("td", {
                                      className:
                                        "py-2 px-3 text-center font-mono font-bold text-slate-700",
                                      children: z.stock,
                                    }),
                                    jsx("td", {
                                      className:
                                        "py-2 px-3 text-center font-mono text-slate-600 line-through",
                                      children: z.oldPrice.toFixed(2),
                                    }),
                                    jsxs("td", {
                                      className:
                                        "py-2 px-3 text-center font-mono font-bold text-[#FF6900]",
                                      children: [
                                        z.modValue,
                                        " ",
                                        z.calcMethod === "percentage"
                                          ? "%"
                                          : i
                                            ? "ج.م"
                                            : "EGP",
                                      ],
                                    }),
                                    jsx("td", {
                                      className:
                                        "py-2 px-3 text-center font-mono font-black text-emerald-600 text-sm",
                                      children: z.newPrice.toFixed(2),
                                    }),
                                    jsx("td", {
                                      className:
                                        "py-2 px-3 text-center font-mono font-black text-orange-600 text-sm",
                                      children: (
                                        z.totalOfferValue ||
                                        z.calculatedModAmount * (z.stock || 1)
                                      ).toFixed(2),
                                    }),
                                    jsx("td", {
                                      className: "py-2 px-3 text-center",
                                      children: jsxs("div", {
                                        className:
                                          "flex items-center justify-center gap-1.5",
                                        children: [
                                          jsx("button", {
                                            type: "button",
                                            onClick: () => C(z),
                                            className:
                                              "p-1 hover:text-[#FF6900] text-slate-400 cursor-pointer transition rounded-[3px] hover:bg-orange-50",
                                            title: i
                                              ? "تعديل العرض لهذا الصنف"
                                              : "Edit",
                                            children: jsx(Pen, { size: 13 }),
                                          }),
                                          jsx("button", {
                                            type: "button",
                                            onClick: () => xe(z.id),
                                            className:
                                              "p-1 hover:text-red-600 text-slate-400 cursor-pointer transition rounded-[3px] hover:bg-red-50",
                                            title: i
                                              ? "حذف من العرض"
                                              : "Remove",
                                            children: jsx(Trash2, { size: 13 }),
                                          }),
                                        ],
                                      }),
                                    }),
                                  ],
                                },
                                z.id,
                              ),
                            ),
                          }),
                        ],
                      }),
                    }),
                    jsx("div", {
                      className: "block sm:hidden space-y-2.5",
                      children: te.map((z) =>
                        jsxs(
                          "div",
                          {
                            className:
                              "bg-white border border-gray-200 rounded-lg p-3 shadow-2xs relative flex flex-col gap-2 transition hover:border-orange-300",
                            children: [
                              jsxs("div", {
                                className:
                                  "flex items-start justify-between gap-2 border-b border-gray-100 pb-2",
                                children: [
                                  jsxs("div", {
                                    className: "flex-1 min-w-0",
                                    children: [
                                      jsx("h4", {
                                        className:
                                          "text-xs font-black text-slate-800 truncate",
                                        title: i ? z.nameAr : z.nameEn,
                                        children: i ? z.nameAr : z.nameEn,
                                      }),
                                      jsxs("div", {
                                        className:
                                          "flex items-center gap-2 mt-0.5 text-[10.5px] font-mono text-slate-500",
                                        children: [
                                          jsx("span", {
                                            children: z.barcode || "—",
                                          }),
                                          jsx("span", {
                                            className: "text-slate-300",
                                            children: "•",
                                          }),
                                          jsx("span", {
                                            children: i
                                              ? `الرصيد: ${z.stock}`
                                              : `Stock: ${z.stock}`,
                                          }),
                                        ],
                                      }),
                                    ],
                                  }),
                                  jsxs("div", {
                                    className: "relative shrink-0",
                                    onClick: ($) => $.stopPropagation(),
                                    children: [
                                      jsx("button", {
                                        type: "button",
                                        onClick: ($) => {
                                          ($.stopPropagation(),
                                            Z(f === z.id ? null : z.id));
                                        },
                                        className: cn(
                                          "w-7 h-7 rounded-[4px] flex items-center justify-center transition cursor-pointer",
                                          f === z.id
                                            ? "bg-orange-50 text-[#FF6900] border border-[#FF6900]"
                                            : "text-slate-400 hover:text-slate-700 hover:bg-slate-100",
                                        ),
                                        children: jsx(EllipsisVertical, {
                                          size: 15,
                                        }),
                                      }),
                                      f === z.id &&
                                        jsxs("div", {
                                          className:
                                            "absolute ltr:right-0 rtl:left-0 top-8 z-30 w-32 bg-white rounded-lg shadow-xl border border-gray-200 py-1 text-xs font-bold divide-y divide-gray-100 animate-in fade-in zoom-in-95 duration-100",
                                          children: [
                                            jsxs("button", {
                                              type: "button",
                                              onClick: () => {
                                                (Z(null), C(z));
                                              },
                                              className:
                                                "w-full px-3 py-1.5 flex items-center gap-2 text-slate-700 hover:bg-orange-50 hover:text-[#FF6900] text-start transition cursor-pointer",
                                              children: [
                                                jsx(Pen, { size: 13 }),
                                                jsx("span", {
                                                  children: i
                                                    ? "تعديل الصنف"
                                                    : "Edit",
                                                }),
                                              ],
                                            }),
                                            jsxs("button", {
                                              type: "button",
                                              onClick: () => {
                                                (Z(null), xe(z.id));
                                              },
                                              className:
                                                "w-full px-3 py-1.5 flex items-center gap-2 text-red-600 hover:bg-red-50 text-start transition cursor-pointer",
                                              children: [
                                                jsx(Trash2, { size: 13 }),
                                                jsx("span", {
                                                  children: i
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
                              jsxs("div", {
                                className:
                                  "grid grid-cols-2 gap-2 text-xs pt-0.5",
                                children: [
                                  jsxs("div", {
                                    className:
                                      "bg-slate-50 p-2 rounded-[5px] border border-gray-150",
                                    children: [
                                      jsx("span", {
                                        className:
                                          "text-[10px] text-slate-400 block font-bold",
                                        children: i
                                          ? "سعر البيع الحالي"
                                          : "Current Price",
                                      }),
                                      jsx("span", {
                                        className:
                                          "font-mono text-xs font-bold text-slate-600 line-through",
                                        children: z.oldPrice.toFixed(2),
                                      }),
                                    ],
                                  }),
                                  jsxs("div", {
                                    className:
                                      "bg-slate-50 p-2 rounded-[5px] border border-gray-150",
                                    children: [
                                      jsx("span", {
                                        className:
                                          "text-[10px] text-slate-400 block font-bold",
                                        children: i
                                          ? "سعر العرض"
                                          : "Offer Price",
                                      }),
                                      jsxs("span", {
                                        className:
                                          "font-mono text-xs font-black text-emerald-600",
                                        children: [
                                          z.newPrice.toFixed(2),
                                          " ",
                                          i ? "ج.م" : "EGP",
                                        ],
                                      }),
                                    ],
                                  }),
                                  jsxs("div", {
                                    className:
                                      "bg-slate-50 p-2 rounded-[5px] border border-gray-150",
                                    children: [
                                      jsx("span", {
                                        className:
                                          "text-[10px] text-slate-400 block font-bold",
                                        children: i
                                          ? "قيمة العرض"
                                          : "Offer Value",
                                      }),
                                      jsxs("span", {
                                        className:
                                          "font-mono text-xs font-black text-[#FF6900]",
                                        children: [
                                          z.modValue,
                                          " ",
                                          z.calcMethod === "percentage"
                                            ? "%"
                                            : i
                                              ? "ج.م"
                                              : "EGP",
                                        ],
                                      }),
                                    ],
                                  }),
                                  jsxs("div", {
                                    className:
                                      "bg-slate-50 p-2 rounded-[5px] border border-gray-150",
                                    children: [
                                      jsx("span", {
                                        className:
                                          "text-[10px] text-slate-400 block font-bold",
                                        children: i
                                          ? "إجمالي قيمة العرض"
                                          : "Total Offer Value",
                                      }),
                                      jsx("span", {
                                        className:
                                          "font-mono text-xs font-black text-orange-600",
                                        children: (
                                          z.totalOfferValue ||
                                          z.calculatedModAmount * (z.stock || 1)
                                        ).toFixed(2),
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                            ],
                          },
                          z.id,
                        ),
                      ),
                    }),
                  ],
                }),
        }),
        jsxs("div", {
          className:
            "bg-[#f3f4f6] px-4 py-2.5 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0",
          children: [
            jsxs("div", {
              className:
                "flex items-center gap-3 text-xs font-bold text-slate-700",
              children: [
                jsx("span", {
                  className: "text-slate-500 font-bold",
                  children: i ? "إجمالي قيمة العرض :" : "Total Offer Value:",
                }),
                jsxs("span", {
                  className: "font-mono font-black text-[#FF6900] text-sm",
                  children: [q.toFixed(2), " ", i ? "ج.م" : "EGP"],
                }),
                jsxs("span", {
                  className: "text-slate-400 text-[11px] font-normal",
                  children: [
                    "(",
                    i ? `عدد الأصناف: ${te.length}` : `Items: ${te.length}`,
                    ")",
                  ],
                }),
              ],
            }),
            jsxs("div", {
              className: "flex items-center gap-2",
              children: [
                jsxs("button", {
                  type: "button",
                  onClick: t,
                  className:
                    "flex items-center gap-1.5 px-3 sm:px-4 h-[32px] bg-white border border-gray-300 hover:bg-slate-100 text-slate-700 rounded-[5px] text-xs font-bold transition cursor-pointer",
                  children: [
                    i
                      ? jsx(ArrowRight, { size: 14 })
                      : jsx(ArrowLeft, { size: 14 }),
                    jsx("span", {
                      className: "hidden sm:inline",
                      children: i ? "إلغاء ورجوع" : "Cancel",
                    }),
                    jsx("span", {
                      className: "sm:hidden inline",
                      children: i ? "إلغاء" : "Cancel",
                    }),
                  ],
                }),
                jsxs("button", {
                  type: "button",
                  disabled: te.length === 0,
                  onClick: Y,
                  className:
                    "flex items-center justify-center gap-1.5 px-3 sm:px-5 h-[32px] bg-[#FF6900] hover:bg-[#e65c00] disabled:opacity-50 text-white rounded-[5px] text-xs font-black shadow-xs transition cursor-pointer active:scale-95",
                  title: i ? "حفظ" : "Save",
                  children: [
                    jsx(Check, {
                      size: 14,
                      className: "stroke-[3] hidden sm:inline",
                    }),
                    jsx("span", { children: i ? "حفظ" : "Save" }),
                  ],
                }),
                jsxs("button", {
                  type: "button",
                  disabled: te.length === 0,
                  onClick: de,
                  className:
                    "flex items-center gap-1.5 px-3 sm:px-4 h-[32px] bg-[#0a1945] hover:bg-[#15275a] disabled:opacity-50 text-white rounded-[5px] text-xs font-black shadow-xs transition cursor-pointer active:scale-95",
                  children: [
                    jsx(Barcode, { size: 14, className: "hidden sm:inline" }),
                    jsx(Printer, { size: 14, className: "sm:hidden inline" }),
                    jsx("span", {
                      className: "hidden sm:inline",
                      children: i
                        ? "حفظ وطباعة باركود"
                        : "Save & Print Barcodes",
                    }),
                    jsx("span", {
                      className: "sm:hidden inline",
                      children: i ? "حفظ + باركود" : "Save + Barcode",
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
        _ &&
          jsx("div", {
            className:
              "fixed inset-0 z-60 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4",
            children: jsxs("div", {
              className:
                "bg-white rounded-xl shadow-2xl border border-gray-300 w-full max-w-sm overflow-hidden p-4 space-y-3 font-sans",
              children: [
                jsxs("div", {
                  className: "flex items-center justify-between border-b pb-2",
                  children: [
                    jsx("h4", {
                      className: "font-bold text-xs text-slate-800",
                      children: i
                        ? "تعديل معايير العرض للصنف"
                        : "Edit Offer for Item",
                    }),
                    jsx("button", {
                      onClick: () => oe(null),
                      className: "text-slate-400 hover:text-slate-600",
                      children: jsx(XIcon, { size: 16 }),
                    }),
                  ],
                }),
                jsxs("div", {
                  className: "space-y-2.5 text-xs",
                  children: [
                    jsxs("div", {
                      children: [
                        jsx("label", {
                          className:
                            "block text-[11px] font-bold text-slate-600 mb-1",
                          children: i ? "طريقة الاحتساب" : "Calculation Method",
                        }),
                        jsxs("select", {
                          value: ne.calcMethod,
                          onChange: (z) =>
                            le(($) => ({ ...$, calcMethod: z.target.value })),
                          className:
                            "w-full bg-slate-50 border border-gray-300 rounded-[5px] p-2 text-xs font-bold",
                          children: [
                            jsx("option", {
                              value: "percentage",
                              children: i ? "نسبة مئوية (%)" : "Percentage (%)",
                            }),
                            jsx("option", {
                              value: "value",
                              children: i
                                ? "قيمة نقدية ثابتة"
                                : "Fixed Cash Value",
                            }),
                          ],
                        }),
                      ],
                    }),
                    jsxs("div", {
                      children: [
                        jsx("label", {
                          className:
                            "block text-[11px] font-bold text-slate-600 mb-1",
                          children: i ? "قيمة العرض" : "Offer Value",
                        }),
                        jsx("input", {
                          type: "number",
                          min: "0",
                          step: "any",
                          value: ne.modValue,
                          onChange: (z) =>
                            le(($) => ({ ...$, modValue: z.target.value })),
                          className:
                            "w-full bg-slate-50 border border-gray-300 rounded-[5px] p-2 text-xs font-black text-center",
                        }),
                      ],
                    }),
                  ],
                }),
                jsxs("div", {
                  className:
                    "flex items-center justify-end gap-2 pt-2 border-t border-gray-100",
                  children: [
                    jsx("button", {
                      type: "button",
                      onClick: () => oe(null),
                      className:
                        "px-3 py-1.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-[5px]",
                      children: i ? "إلغاء" : "Cancel",
                    }),
                    jsx("button", {
                      type: "button",
                      onClick: N,
                      className:
                        "px-4 py-1.5 text-xs font-bold text-white bg-[#FF6900] hover:bg-[#e65c00] rounded-[5px]",
                      children: i ? "تطبيق" : "Apply",
                    }),
                  ],
                }),
              ],
            }),
          }),
      ],
    }),
  });
}
