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

export default function PriceModificationCreateCanvas({
  onClose: t,
  lang: a,
  products: n,
  onSave: o,
  onSaveAndPrint: l,
}) {
  const r = a === "ar",
    [i, p] = React.useState("increase"),
    [x, j] = React.useState("value"),
    [u, y] = React.useState(false),
    [g, w] = React.useState(""),
    [k, M] = React.useState(""),
    [F, c] = React.useState(null),
    [T, se] = React.useState(false),
    [B, W] = React.useState([]),
    [f, Z] = React.useState(null),
    [D, fe] = React.useState(null),
    [V, te] = React.useState({
      modValue: "",
      modType: "increase",
      calcMethod: "value",
    }),
    ae = React.useRef(null),
    _ = React.useRef(null),
    oe = React.useMemo(() => {
      if (!k) return [];
      const xe = k.toLowerCase().trim();
      return n
        .filter(
          (C) =>
            (C.nameAr && C.nameAr.toLowerCase().includes(xe)) ||
            (C.nameEn && C.nameEn.toLowerCase().includes(xe)) ||
            (C.name && C.name.toLowerCase().includes(xe)) ||
            (C.barcode && C.barcode.toLowerCase().includes(xe)) ||
            (C.code && C.code.toLowerCase().includes(xe)),
        )
        .slice(0, 8);
    }, [k, n]),
    ne = (xe, C, N, q, Y) => {
      let de = 0;
      q === "percentage" ? (de = (xe * N) / 100) : (de = N);
      let z = Y === "increase" ? xe + de : Math.max(0, xe - de);
      const $ = de * (C || 1);
      return { calculatedModAmount: de, newPrice: z, totalModValue: $ };
    },
    le = (xe, C) => {
      const N = xe.salePrice ?? xe.sellPrice ?? xe.price ?? 0,
        q =
          typeof xe.quantity == "number"
            ? xe.quantity
            : typeof xe.stock == "number"
              ? xe.stock
              : typeof xe.currentStock == "number"
                ? xe.currentStock
                : typeof xe.balance == "number"
                  ? xe.balance
                  : 25,
        {
          calculatedModAmount: Y,
          newPrice: de,
          totalModValue: z,
        } = ne(N, q, C, x, i),
        $ = {
          id: xe.id || Date.now().toString() + Math.random(),
          productId: xe.id || xe.code,
          code: xe.code || xe.sku || "",
          barcode: xe.barcode || "",
          nameAr: xe.nameAr || xe.name || "",
          nameEn: xe.nameEn || xe.name || "",
          stock: q,
          oldPrice: N,
          modType: i,
          calcMethod: x,
          modValue: C,
          calculatedModAmount: Y,
          newPrice: de,
          totalModValue: z,
        };
      (W((H) => {
        const P = H.findIndex((U) => U.id === $.id);
        if (P >= 0) {
          const U = [...H];
          return ((U[P] = $), U);
        }
        return [$, ...H];
      }),
        M(""),
        c(null),
        se(false),
        u || w(""),
        setTimeout(() => {
          ae.current && ae.current.focus();
        }, 50));
    },
    b = (xe) => {
      if ((se(false), u)) {
        const C = parseFloat(g) || 0;
        if (C > 0) {
          le(xe, C);
          return;
        }
      }
      (c(xe),
        M(r ? xe.nameAr || xe.name : xe.nameEn || xe.name),
        setTimeout(() => {
          _.current && (_.current.focus(), _.current.select());
        }, 50));
    },
    he = (xe) => {
      if (xe.key === "Enter") {
        xe.preventDefault();
        const C = parseFloat(g) || 0;
        F && C > 0 && le(F, C);
      }
    },
    v = (xe) => {
      xe.key === "Enter" && (xe.preventDefault(), oe.length > 0 && b(oe[0]));
    },
    S = (xe) => {
      W((C) => C.filter((N) => N.id !== xe));
    },
    E = (xe) => {
      (fe(xe),
        te({
          modValue: String(xe.modValue),
          modType: xe.modType || "increase",
          calcMethod: xe.calcMethod || "value",
        }));
    },
    I = () => {
      if (!D) return;
      const xe = parseFloat(V.modValue) || 0,
        C = D.oldPrice,
        N = D.stock || 1,
        {
          calculatedModAmount: q,
          newPrice: Y,
          totalModValue: de,
        } = ne(C, N, xe, V.calcMethod, V.modType);
      (W((z) =>
        z.map(($) =>
          $.id === D.id
            ? {
                ...$,
                modType: V.modType,
                calcMethod: V.calcMethod,
                modValue: xe,
                calculatedModAmount: q,
                newPrice: Y,
                totalModValue: de,
              }
            : $,
        ),
      ),
        fe(null));
    },
    re = React.useMemo(
      () =>
        B.reduce((xe, C) => {
          const N = C.totalModValue || C.calculatedModAmount * (C.stock || 1);
          return C.modType === "decrease" ? xe - N : xe + N;
        }, 0),
      [B],
    );
  return jsx("div", {
    className:
      "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-2 sm:p-4 overflow-hidden",
    children: jsxs("div", {
      className:
        "w-full max-w-5xl h-[90vh] sm:h-[92vh] max-h-[92vh] min-h-[90vh] sm:min-h-[92vh] bg-white rounded-xl shadow-2xl border border-gray-300 overflow-hidden flex flex-col font-sans",
      dir: r ? "rtl" : "ltr",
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
                  children: r
                    ? "تعديل سعر اصناف معينه"
                    : "Modify Specific Items Price",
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
                className: "w-full sm:w-[175px] shrink-0",
                children: [
                  jsx("label", {
                    className:
                      "block text-[11px] font-bold text-slate-700 mb-1",
                    children: r ? "نوع التعديل" : "Adjustment Type",
                  }),
                  jsxs("select", {
                    value: i,
                    onChange: (xe) => p(xe.target.value),
                    className:
                      "w-full bg-white border border-gray-300 rounded-[5px] h-[34px] px-2 text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] cursor-pointer",
                    children: [
                      jsx("option", {
                        value: "increase",
                        children: r ? "زياده قيمه الاسعار" : "Increase Price",
                      }),
                      jsx("option", {
                        value: "decrease",
                        children: r ? "خفض قيمه الاسعار" : "Decrease Price",
                      }),
                    ],
                  }),
                ],
              }),
              jsxs("div", {
                className: "w-full sm:w-[155px] shrink-0",
                children: [
                  jsx("label", {
                    className:
                      "block text-[11px] font-bold text-slate-700 mb-1",
                    children: r ? "طريقه احتساب التعديل" : "Calculation Method",
                  }),
                  jsxs("select", {
                    value: x,
                    onChange: (xe) => j(xe.target.value),
                    className:
                      "w-full bg-white border border-gray-300 rounded-[5px] h-[34px] px-2 text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] cursor-pointer",
                    children: [
                      jsx("option", {
                        value: "value",
                        children: r ? "قيمة نقدية ثابتة" : "Fixed Cash Value",
                      }),
                      jsx("option", {
                        value: "percentage",
                        children: r ? "نسبة مئوية (%)" : "Percentage (%)",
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
                        children: r ? "بحث بالاسم أو الباركود" : "Search Item",
                      }),
                      jsxs("label", {
                        className:
                          "flex items-center gap-1 cursor-pointer select-none text-[11px] font-bold text-slate-700 hover:text-[#FF6900] transition",
                        children: [
                          jsx("input", {
                            type: "checkbox",
                            checked: u,
                            onChange: (xe) => {
                              const C = xe.target.checked;
                              (y(C), C || w(""));
                            },
                            className:
                              "w-3.5 h-3.5 accent-[#FF6900] rounded cursor-pointer",
                          }),
                          jsx("span", {
                            children: r
                              ? "تثبيت قيمه التعديل"
                              : "Lock Mod Value",
                          }),
                        ],
                      }),
                    ],
                  }),
                  jsxs("div", {
                    className: "relative",
                    children: [
                      jsx("input", {
                        ref: ae,
                        type: "text",
                        value: k,
                        onChange: (xe) => {
                          (M(xe.target.value), se(true));
                        },
                        onKeyDown: v,
                        onFocus: () => se(true),
                        placeholder: r
                          ? "اكتب اسم الصنف أو الباركود..."
                          : "Type item name or barcode...",
                        className:
                          "w-full bg-white border border-gray-300 rounded-[5px] h-[34px] rtl:pl-8 rtl:pr-8 ltr:pr-8 ltr:pl-8 text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900]",
                      }),
                      jsx(Search, {
                        size: 14,
                        className:
                          "absolute top-2.5 rtl:right-2.5 ltr:left-2.5 text-slate-400",
                      }),
                      k &&
                        jsx("button", {
                          type: "button",
                          onClick: () => {
                            (M(""), c(null));
                          },
                          className:
                            "absolute top-2.5 rtl:left-2.5 ltr:right-2.5 text-slate-400 hover:text-red-500",
                          children: jsx(XIcon, { size: 14 }),
                        }),
                    ],
                  }),
                  T &&
                    oe.length > 0 &&
                    jsx("div", {
                      className:
                        "absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-[8px] shadow-xl max-h-56 overflow-y-auto",
                      children: oe.map((xe) => {
                        const C = xe.salePrice ?? xe.sellPrice ?? xe.price ?? 0,
                          N =
                            typeof xe.quantity == "number"
                              ? xe.quantity
                              : typeof xe.stock == "number"
                                ? xe.stock
                                : typeof xe.currentStock == "number"
                                  ? xe.currentStock
                                  : 25;
                        return jsxs(
                          "div",
                          {
                            onClick: () => b(xe),
                            className:
                              "p-2 border-b border-gray-100 hover:bg-orange-50 cursor-pointer flex items-center justify-between text-xs",
                            children: [
                              jsxs("div", {
                                children: [
                                  jsx("div", {
                                    className: "font-bold text-slate-800",
                                    children: r
                                      ? xe.nameAr || xe.name
                                      : xe.nameEn || xe.name,
                                  }),
                                  jsxs("div", {
                                    className:
                                      "text-[10px] text-slate-400 font-mono flex items-center gap-2",
                                    children: [
                                      jsxs("span", {
                                        className: "flex items-center gap-0.5",
                                        children: [
                                          jsx(Barcode, { size: 11 }),
                                          xe.barcode ||
                                            xe.code ||
                                            "بدون باركود",
                                        ],
                                      }),
                                      jsx("span", { children: "•" }),
                                      jsx("span", {
                                        children: r
                                          ? `الرصيد: ${N}`
                                          : `Stock: ${N}`,
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className:
                                  "font-mono font-black text-[#FF6900]",
                                children: [
                                  C.toFixed(2),
                                  " ",
                                  r ? "ج.م" : "EGP",
                                ],
                              }),
                            ],
                          },
                          xe.id,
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
                    children: r ? "قيمه التعديل" : "Mod Val",
                  }),
                  jsx("input", {
                    ref: _,
                    type: "number",
                    min: "0",
                    step: "any",
                    value: g,
                    onChange: (xe) => w(xe.target.value),
                    onKeyDown: he,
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
            B.length === 0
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
                      children: r
                        ? "لم يتم إضافة أصناف إلى التعديل بعد"
                        : "No items added to adjustment yet",
                    }),
                    jsx("p", {
                      className: "text-[11px] text-slate-400 mt-1",
                      children: r
                        ? "حدد نوع وطريقة التعديل وابحث عن الصنف لإضافته مباشرة للجدول"
                        : "Set modification criteria and search for items to add",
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
                                  children: r ? "باركود الصنف" : "Barcode",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3",
                                  children: r ? "اسم الصنف" : "Item Name",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3 text-center",
                                  children: r
                                    ? "رصيده بالفروع"
                                    : "Branch Stock",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3 text-center",
                                  children: r ? "سعر البيع" : "Selling Price",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3 text-center",
                                  children: r ? "قيمه التعديل" : "Mod Value",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3 text-center",
                                  children: r ? "السعر الجديد" : "New Price",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3 text-center",
                                  children: r
                                    ? "اجمالى قيمه التعديل"
                                    : "Total Mod Value",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3 text-center w-[75px]",
                                  children: r ? "الإجراءات" : "Actions",
                                }),
                              ],
                            }),
                          }),
                          jsx("tbody", {
                            className: "divide-y divide-gray-200 bg-white",
                            children: B.map((xe) =>
                              jsxs(
                                "tr",
                                {
                                  className:
                                    "hover:bg-orange-50/20 transition h-[40px]",
                                  children: [
                                    jsx("td", {
                                      className:
                                        "py-2 px-3 text-center font-mono text-slate-600 font-bold",
                                      children: xe.barcode || "—",
                                    }),
                                    jsx("td", {
                                      className:
                                        "py-2 px-3 font-bold text-slate-800",
                                      children: r ? xe.nameAr : xe.nameEn,
                                    }),
                                    jsx("td", {
                                      className:
                                        "py-2 px-3 text-center font-mono font-bold text-slate-700",
                                      children: xe.stock,
                                    }),
                                    jsx("td", {
                                      className:
                                        "py-2 px-3 text-center font-mono text-slate-600 line-through",
                                      children: xe.oldPrice.toFixed(2),
                                    }),
                                    jsxs("td", {
                                      className: cn(
                                        "py-2 px-3 text-center font-mono font-bold",
                                        xe.modType === "decrease"
                                          ? "text-red-500"
                                          : "text-emerald-600",
                                      ),
                                      children: [
                                        jsx("span", {
                                          children:
                                            xe.modType === "decrease"
                                              ? "-"
                                              : "+",
                                        }),
                                        xe.modValue,
                                        " ",
                                        xe.calcMethod === "percentage"
                                          ? "%"
                                          : r
                                            ? "ج.م"
                                            : "EGP",
                                      ],
                                    }),
                                    jsx("td", {
                                      className:
                                        "py-2 px-3 text-center font-mono font-black text-emerald-600 text-sm",
                                      children: xe.newPrice.toFixed(2),
                                    }),
                                    jsxs("td", {
                                      className: cn(
                                        "py-2 px-3 text-center font-mono font-black text-sm",
                                        xe.modType === "decrease"
                                          ? "text-red-500"
                                          : "text-emerald-600",
                                      ),
                                      children: [
                                        xe.modType === "decrease" ? "-" : "",
                                        (
                                          xe.totalModValue ||
                                          xe.calculatedModAmount *
                                            (xe.stock || 1)
                                        ).toFixed(2),
                                      ],
                                    }),
                                    jsx("td", {
                                      className: "py-2 px-3 text-center",
                                      children: jsxs("div", {
                                        className:
                                          "flex items-center justify-center gap-1.5",
                                        children: [
                                          jsx("button", {
                                            type: "button",
                                            onClick: () => E(xe),
                                            className:
                                              "p-1 hover:text-[#FF6900] text-slate-400 cursor-pointer transition rounded-[3px] hover:bg-orange-50",
                                            title: r
                                              ? "تعديل هذا الصنف"
                                              : "Edit",
                                            children: jsx(Pen, { size: 13 }),
                                          }),
                                          jsx("button", {
                                            type: "button",
                                            onClick: () => S(xe.id),
                                            className:
                                              "p-1 hover:text-red-600 text-slate-400 cursor-pointer transition rounded-[3px] hover:bg-red-50",
                                            title: r
                                              ? "حذف من التعديل"
                                              : "Remove",
                                            children: jsx(Trash2, { size: 13 }),
                                          }),
                                        ],
                                      }),
                                    }),
                                  ],
                                },
                                xe.id,
                              ),
                            ),
                          }),
                        ],
                      }),
                    }),
                    jsx("div", {
                      className: "block sm:hidden space-y-2.5",
                      children: B.map((xe) =>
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
                                        title: r ? xe.nameAr : xe.nameEn,
                                        children: r ? xe.nameAr : xe.nameEn,
                                      }),
                                      jsxs("div", {
                                        className:
                                          "flex items-center gap-2 mt-0.5 text-[10.5px] font-mono text-slate-500",
                                        children: [
                                          jsx("span", {
                                            children: xe.barcode || "—",
                                          }),
                                          jsx("span", {
                                            className: "text-slate-300",
                                            children: "•",
                                          }),
                                          jsx("span", {
                                            children: r
                                              ? `الرصيد: ${xe.stock}`
                                              : `Stock: ${xe.stock}`,
                                          }),
                                        ],
                                      }),
                                    ],
                                  }),
                                  jsxs("div", {
                                    className: "relative shrink-0",
                                    onClick: (C) => C.stopPropagation(),
                                    children: [
                                      jsx("button", {
                                        type: "button",
                                        onClick: (C) => {
                                          (C.stopPropagation(),
                                            Z(f === xe.id ? null : xe.id));
                                        },
                                        className: cn(
                                          "w-7 h-7 rounded-[4px] flex items-center justify-center transition cursor-pointer",
                                          f === xe.id
                                            ? "bg-orange-50 text-[#FF6900] border border-[#FF6900]"
                                            : "text-slate-400 hover:text-slate-700 hover:bg-slate-100",
                                        ),
                                        children: jsx(EllipsisVertical, {
                                          size: 15,
                                        }),
                                      }),
                                      f === xe.id &&
                                        jsxs("div", {
                                          className:
                                            "absolute ltr:right-0 rtl:left-0 top-8 z-30 w-32 bg-white rounded-lg shadow-xl border border-gray-200 py-1 text-xs font-bold divide-y divide-gray-100 animate-in fade-in zoom-in-95 duration-100",
                                          children: [
                                            jsxs("button", {
                                              type: "button",
                                              onClick: () => {
                                                (Z(null), E(xe));
                                              },
                                              className:
                                                "w-full px-3 py-1.5 flex items-center gap-2 text-slate-700 hover:bg-orange-50 hover:text-[#FF6900] text-start transition cursor-pointer",
                                              children: [
                                                jsx(Pen, { size: 13 }),
                                                jsx("span", {
                                                  children: r
                                                    ? "تعديل الصنف"
                                                    : "Edit",
                                                }),
                                              ],
                                            }),
                                            jsxs("button", {
                                              type: "button",
                                              onClick: () => {
                                                (Z(null), S(xe.id));
                                              },
                                              className:
                                                "w-full px-3 py-1.5 flex items-center gap-2 text-red-600 hover:bg-red-50 text-start transition cursor-pointer",
                                              children: [
                                                jsx(Trash2, { size: 13 }),
                                                jsx("span", {
                                                  children: r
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
                                        children: r
                                          ? "سعر البيع الحالي"
                                          : "Current Price",
                                      }),
                                      jsx("span", {
                                        className:
                                          "font-mono text-xs font-bold text-slate-600 line-through",
                                        children: xe.oldPrice.toFixed(2),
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
                                        children: r
                                          ? "السعر الجديد"
                                          : "New Price",
                                      }),
                                      jsxs("span", {
                                        className:
                                          "font-mono text-xs font-black text-emerald-600",
                                        children: [
                                          xe.newPrice.toFixed(2),
                                          " ",
                                          r ? "ج.م" : "EGP",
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
                                        children: r
                                          ? "قيمة التعديل"
                                          : "Mod Value",
                                      }),
                                      jsxs("span", {
                                        className: cn(
                                          "font-mono text-xs font-black",
                                          xe.modType === "decrease"
                                            ? "text-red-500"
                                            : "text-emerald-600",
                                        ),
                                        children: [
                                          xe.modType === "decrease" ? "-" : "+",
                                          xe.modValue,
                                          " ",
                                          xe.calcMethod === "percentage"
                                            ? "%"
                                            : r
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
                                        children: r
                                          ? "إجمالي قيمة التعديل"
                                          : "Total Mod Value",
                                      }),
                                      jsxs("span", {
                                        className: cn(
                                          "font-mono text-xs font-black",
                                          xe.modType === "decrease"
                                            ? "text-red-500"
                                            : "text-emerald-600",
                                        ),
                                        children: [
                                          xe.modType === "decrease" ? "-" : "",
                                          (
                                            xe.totalModValue ||
                                            xe.calculatedModAmount *
                                              (xe.stock || 1)
                                          ).toFixed(2),
                                        ],
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                            ],
                          },
                          xe.id,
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
                  children: r ? "اجمالى قيمه التعديلات :" : "Total Mod Value:",
                }),
                jsxs("span", {
                  className: cn(
                    "font-mono font-black text-sm",
                    re < 0
                      ? "text-red-500"
                      : re > 0
                        ? "text-emerald-600"
                        : "text-[#FF6900]",
                  ),
                  children: [
                    re < 0 ? "-" : re > 0 ? "+" : "",
                    Math.abs(re).toFixed(2),
                    " ",
                    r ? "ج.م" : "EGP",
                  ],
                }),
                jsxs("span", {
                  className: "text-slate-400 text-[11px] font-normal",
                  children: [
                    "(",
                    r ? `عدد الأصناف: ${B.length}` : `Items: ${B.length}`,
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
                    r
                      ? jsx(ArrowRight, { size: 14 })
                      : jsx(ArrowLeft, { size: 14 }),
                    jsx("span", {
                      className: "sm:inline hidden",
                      children: r ? "إلغاء ورجوع" : "Cancel",
                    }),
                    jsx("span", {
                      className: "sm:hidden inline",
                      children: r ? "إلغاء" : "Cancel",
                    }),
                  ],
                }),
                jsxs("button", {
                  type: "button",
                  disabled: B.length === 0,
                  onClick: () => o(B),
                  className:
                    "flex items-center justify-center gap-1.5 px-3 sm:px-5 h-[32px] bg-[#FF6900] hover:bg-[#e65c00] disabled:opacity-50 text-white rounded-[5px] text-xs font-black shadow-xs transition cursor-pointer active:scale-95",
                  title: r ? "حفظ" : "Save",
                  children: [
                    jsx(Check, {
                      size: 14,
                      className: "stroke-[3] hidden sm:inline",
                    }),
                    jsx("span", { children: r ? "حفظ" : "Save" }),
                  ],
                }),
                jsxs("button", {
                  type: "button",
                  disabled: B.length === 0,
                  onClick: () => l(B),
                  className:
                    "flex items-center gap-1.5 px-3 sm:px-4 h-[32px] bg-[#0a1945] hover:bg-[#15275a] disabled:opacity-50 text-white rounded-[5px] text-xs font-black shadow-xs transition cursor-pointer active:scale-95",
                  children: [
                    jsx(Barcode, { size: 14, className: "hidden sm:inline" }),
                    jsx(Printer, { size: 14, className: "sm:hidden inline" }),
                    jsx("span", {
                      className: "hidden sm:inline",
                      children: r
                        ? "حفظ وطباعه باركود"
                        : "Save & Print Barcodes",
                    }),
                    jsx("span", {
                      className: "sm:hidden inline",
                      children: r ? "حفظ + باركود" : "Save + Barcode",
                    }),
                  ],
                }),
              ],
            }),
          ],
        }),
        D &&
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
                      children: r
                        ? `تعديل معايير الصنف: ${D.nameAr}`
                        : `Edit Item: ${D.nameEn}`,
                    }),
                    jsx("button", {
                      onClick: () => fe(null),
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
                          children: r ? "نوع التعديل" : "Adjustment Type",
                        }),
                        jsxs("select", {
                          value: V.modType,
                          onChange: (xe) =>
                            te((C) => ({ ...C, modType: xe.target.value })),
                          className:
                            "w-full bg-slate-50 border border-gray-300 rounded-[5px] p-2 text-xs font-bold",
                          children: [
                            jsx("option", {
                              value: "increase",
                              children: r
                                ? "زياده قيمه الاسعار"
                                : "Increase Price",
                            }),
                            jsx("option", {
                              value: "decrease",
                              children: r
                                ? "خفض قيمه الاسعار"
                                : "Decrease Price",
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
                          children: r
                            ? "طريقه احتساب التعديل"
                            : "Calculation Method",
                        }),
                        jsxs("select", {
                          value: V.calcMethod,
                          onChange: (xe) =>
                            te((C) => ({ ...C, calcMethod: xe.target.value })),
                          className:
                            "w-full bg-slate-50 border border-gray-300 rounded-[5px] p-2 text-xs font-bold",
                          children: [
                            jsx("option", {
                              value: "value",
                              children: r
                                ? "قيمة نقدية ثابتة"
                                : "Fixed Cash Value",
                            }),
                            jsx("option", {
                              value: "percentage",
                              children: r ? "نسبة مئوية (%)" : "Percentage (%)",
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
                          children: r ? "قيمه التعديل" : "Mod Value",
                        }),
                        jsx("input", {
                          type: "number",
                          min: "0",
                          step: "any",
                          value: V.modValue,
                          onChange: (xe) =>
                            te((C) => ({ ...C, modValue: xe.target.value })),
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
                      onClick: () => fe(null),
                      className:
                        "px-3 py-1.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-[5px]",
                      children: r ? "إلغاء" : "Cancel",
                    }),
                    jsx("button", {
                      type: "button",
                      onClick: I,
                      className:
                        "px-4 py-1.5 text-xs font-bold text-white bg-[#FF6900] hover:bg-[#e65c00] rounded-[5px]",
                      children: r ? "تطبيق" : "Apply",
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
