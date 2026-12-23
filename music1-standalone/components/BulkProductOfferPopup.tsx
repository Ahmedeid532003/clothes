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

export default function BulkProductOfferPopup({
  onClose: t,
  lang: a,
  products: n,
  onReview: o,
}) {
  const l = a === "ar",
    r = () => {
      const S = new Date();
      return (S.setDate(S.getDate() + 30), S.toISOString().split("T")[0]);
    },
    [i, p] = React.useState([]),
    [x, j] = React.useState([]),
    [u, y] = React.useState([]),
    [g, w] = React.useState([]),
    [k, M] = React.useState([]),
    [F, c] = React.useState([]),
    [T, se] = React.useState([]),
    [B, W] = React.useState(r()),
    [f, Z] = React.useState(false),
    [D, fe] = React.useState("percentage"),
    [V, te] = React.useState("15"),
    ae = React.useMemo(() => {
      const S = new Set();
      return (
        n.forEach((I) => {
          const re = I.supplier || I.supplierAr || I.supplierName;
          re && S.add(re);
        }),
        Array.from(S)
      );
    }, [n, l]),
    _ = React.useMemo(() => {
      const S = new Set();
      return (
        n.forEach((I) => {
          const re = l
            ? I.division || I.department || I.categoryAr || I.category
            : I.divisionEn || I.departmentEn || I.categoryEn || I.category;
          re && S.add(re);
        }),
        (l
          ? [
              "ملابس حريمي",
              "ملابس رجالي",
              "ملابس أطفال",
              "أحذية وحقائب",
              "إكسسوارات وعطور",
              "أدوات وأجهزة منزلية",
            ]
          : [
              "Women's Apparel",
              "Men's Apparel",
              "Kids & Infants",
              "Shoes & Bags",
              "Accessories",
              "Home Appliances",
            ]
        ).forEach((I) => S.add(I)),
        Array.from(S)
      );
    }, [n, l]),
    oe = React.useMemo(() => {
      const S = new Set();
      return (
        n.forEach((I) => {
          const re = I.season || I.seasonAr;
          re && S.add(re);
        }),
        (l
          ? [
              "صيف 2026",
              "شتاء 2026",
              "ربيع 2026",
              "خريف 2026",
              "مستمر طوال العام",
            ]
          : [
              "Summer 2026",
              "Winter 2026",
              "Spring 2026",
              "Autumn 2026",
              "All-Year Continuous",
            ]
        ).forEach((I) => S.add(I)),
        Array.from(S)
      );
    }, [n, l]),
    ne = React.useMemo(() => {
      const S = new Set();
      return (
        n.forEach((I) => {
          const re = I.brand || I.brandAr || I.brandEn;
          re && S.add(re);
        }),
        (l
          ? ["أديداس", "بوما", "نايك", "", "سامسونج", "أبل", "إل جي", "دفينشي"]
          : [
              "Adidas",
              "Puma",
              "Nike",
              "Zara",
              "Samsung",
              "Apple",
              "LG",
              "DaVinci",
            ]
        ).forEach((I) => S.add(I)),
        Array.from(S)
      );
    }, [n, l]),
    le = React.useMemo(() => {
      const S = new Set();
      return (
        n.forEach((I) => {
          const re = I.group || I.groupAr || I.groupName;
          re && S.add(re);
        }),
        (l
          ? [
              "أصناف لا تكرر",
              "أصناف راكدة",
              "أصناف قديمة تصفية",
              "مجموعة موسم الأعياد",
              "كاجوال شبابي",
              "كلاسيك رسمي",
            ]
          : [
              "Non-Repeatable Items",
              "Slow-Moving Inventory",
              "Clearance Stock",
              "Holiday Festival Group",
              "Casual Youth",
              "Classic Formal",
            ]
        ).forEach((I) => S.add(I)),
        Array.from(S)
      );
    }, [n, l]),
    b = React.useMemo(() => {
      const S = new Set();
      return (
        n.forEach((I) => {
          const re =
            I.subcategory ||
            I.subCategoryAr ||
            I.itemClassification ||
            I.itemType;
          re && S.add(re);
        }),
        (l
          ? [
              "بنطلون",
              "عباية",
              "قميص كاجوال",
              "تي شيرت قطني",
              "جاكيت وسويتر",
              "شوز رياضي",
            ]
          : [
              "Pants",
              "Abaya",
              "Casual Shirt",
              "Cotton T-Shirt",
              "Jacket & Sweater",
              "Sports Shoes",
            ]
        ).forEach((I) => S.add(I)),
        Array.from(S)
      );
    }, [n, l]),
    he = React.useMemo(() => {
      const S = new Set();
      return (
        n.forEach((I) => {
          const re = I.location || I.shelfLocation || I.warehouse;
          re && S.add(re);
        }),
        (l
          ? [
              "الرف A1 - المخزن الرئيسي",
              "صالة العرض - ستاند 1",
              "المخزن الفرعي - الرف B2",
              "المستودع الرئيسي - قسم 3",
              "منطقة العروض الخاصة",
            ]
          : [
              "Shelf A1 - Main Warehouse",
              "Showroom - Stand 1",
              "Sub-store - Shelf B2",
              "Main Warehouse - Sec 3",
              "Special Promotions Area",
            ]
        ).forEach((I) => S.add(I)),
        Array.from(S)
      );
    }, [n, l]),
    v = () => {
      const S = parseFloat(V) || 0;
      o({
        suppliers: i,
        departments: x,
        seasons: u,
        brands: g,
        groups: k,
        subcategories: F,
        locations: T,
        endDate: f ? null : B,
        isPermanent: f,
        calcMethod: D,
        modValue: S,
      });
    };
  return jsx("div", {
    className:
      "fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-3 overflow-y-auto",
    children: jsxs(motion.div, {
      initial: { opacity: 0, scale: 0.96 },
      animate: { opacity: 1, scale: 1 },
      exit: { opacity: 0, scale: 0.96 },
      className:
        "w-full max-w-[620px] bg-white rounded-xl shadow-2xl border border-gray-300 overflow-hidden flex flex-col font-sans",
      dir: l ? "rtl" : "ltr",
      children: [
        jsxs("div", {
          className:
            "bg-[#FF6900] h-[46px] min-h-[46px] max-h-[46px] px-4 flex items-center justify-between text-white select-none shrink-0",
          children: [
            jsxs("div", {
              className: "flex items-center gap-2",
              children: [
                jsx(Tag, { size: 18, className: "stroke-[2.5]" }),
                jsx("h3", {
                  className: "font-black text-sm tracking-wide",
                  children: l
                    ? "انشاء عرض مجمع على الأصناف"
                    : "Create Bulk Item Offer",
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
        jsxs("div", {
          className:
            "p-4 sm:p-5 space-y-4 max-h-[80vh] overflow-y-auto overflow-x-hidden",
          children: [
            jsxs("div", {
              className: "space-y-2",
              children: [
                jsxs("div", {
                  className:
                    "text-xs font-black text-slate-800 border-b border-gray-200 pb-1.5 flex items-center justify-between",
                  children: [
                    jsx("span", {
                      children: l
                        ? "1. فلاتر وتصنيفات الأصناف المشمولة بالعرض:"
                        : "1. Target Items Scope Filters:",
                    }),
                    i.length +
                      x.length +
                      u.length +
                      g.length +
                      k.length +
                      F.length +
                      T.length >
                      0 &&
                      jsx("button", {
                        type: "button",
                        onClick: () => {
                          (p([]), j([]), y([]), w([]), M([]), c([]), se([]));
                        },
                        className:
                          "text-[11px] font-bold text-red-500 hover:underline cursor-pointer",
                        children: l ? "إعادة ضبط الفلاتر" : "Reset Filters",
                      }),
                  ],
                }),
                jsxs("div", {
                  className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1",
                  children: [
                    jsx("div", {
                      children: jsx(StudioOfferMultiSelect, {
                        placeholder: l ? "اختر المورد" : "Select Supplier",
                        options: ae,
                        selected: i,
                        onChange: p,
                        isAr: l,
                      }),
                    }),
                    jsx("div", {
                      children: jsx(StudioOfferMultiSelect, {
                        placeholder: l ? "اختر القسم" : "Select Department",
                        options: _,
                        selected: x,
                        onChange: j,
                        isAr: l,
                      }),
                    }),
                    jsx("div", {
                      children: jsx(StudioOfferMultiSelect, {
                        placeholder: l ? "اختر الموسم" : "Select Season",
                        options: oe,
                        selected: u,
                        onChange: y,
                        isAr: l,
                      }),
                    }),
                    jsx("div", {
                      children: jsx(StudioOfferMultiSelect, {
                        placeholder: l ? "اختر البراند" : "Select Brand",
                        options: ne,
                        selected: g,
                        onChange: w,
                        isAr: l,
                      }),
                    }),
                    jsx("div", {
                      children: jsx(StudioOfferMultiSelect, {
                        placeholder: l
                          ? "اختر مجموعة الصنف"
                          : "Select Item Group",
                        options: le,
                        selected: k,
                        onChange: M,
                        isAr: l,
                      }),
                    }),
                    jsx("div", {
                      children: jsx(StudioOfferMultiSelect, {
                        placeholder: l
                          ? "اختر بند الصنف"
                          : "Select Item Classification",
                        options: b,
                        selected: F,
                        onChange: c,
                        isAr: l,
                      }),
                    }),
                    jsx("div", {
                      children: jsx(StudioOfferMultiSelect, {
                        placeholder: l
                          ? "اختر مكان الصنف"
                          : "Select Item Location",
                        options: he,
                        selected: T,
                        onChange: se,
                        isAr: l,
                      }),
                    }),
                  ],
                }),
              ],
            }),
            jsxs("div", {
              className: "space-y-2 pt-2 border-t border-gray-200",
              children: [
                jsx("h4", {
                  className: "text-xs font-black text-slate-800 pb-1",
                  children: l
                    ? "2. معايير وتاريخ وسريان العرض:"
                    : "2. Offer Schedule & Value Criteria:",
                }),
                jsxs("div", {
                  className:
                    "flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5",
                  children: [
                    jsxs("div", {
                      className: "flex-1 min-w-[210px]",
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
                                  children: l
                                    ? "العرض ساري إلى :"
                                    : "Valid Until:",
                                }),
                              ],
                            }),
                            jsxs("label", {
                              className:
                                "flex items-center gap-1 cursor-pointer select-none text-[11px] font-bold text-slate-700 hover:text-[#FF6900] transition",
                              children: [
                                jsx("input", {
                                  type: "checkbox",
                                  checked: f,
                                  onChange: (S) => Z(S.target.checked),
                                  className:
                                    "w-3.5 h-3.5 accent-[#FF6900] rounded cursor-pointer",
                                }),
                                jsx("span", {
                                  children: l ? "دائم" : "Permanent",
                                }),
                              ],
                            }),
                          ],
                        }),
                        jsx("input", {
                          type: "date",
                          disabled: f,
                          value: B,
                          onChange: (S) => W(S.target.value),
                          className: cn(
                            "w-full border border-gray-300 rounded-[5px] h-[36px] px-2.5 text-xs font-bold outline-none transition-colors",
                            f
                              ? "bg-slate-100 text-slate-400 cursor-not-allowed border-gray-200"
                              : "bg-white text-slate-800 focus:border-[#FF6900]",
                          ),
                        }),
                      ],
                    }),
                    jsxs("div", {
                      className: "flex-1 min-w-[160px]",
                      children: [
                        jsx("label", {
                          className:
                            "block text-[11px] font-bold text-slate-700 mb-1",
                          children: l
                            ? "طريقة احتساب العرض"
                            : "Calculation Method",
                        }),
                        jsxs("select", {
                          value: D,
                          onChange: (S) => fe(S.target.value),
                          className:
                            "w-full bg-white border border-gray-300 text-slate-800 text-xs rounded-[5px] h-[36px] px-2.5 outline-none font-bold cursor-pointer focus:border-[#FF6900]",
                          children: [
                            jsx("option", {
                              value: "percentage",
                              children: l ? "نسبة مئوية (%)" : "Percentage (%)",
                            }),
                            jsx("option", {
                              value: "value",
                              children: l
                                ? "قيمة نقدية ثابتة"
                                : "Fixed Cash Amount",
                            }),
                          ],
                        }),
                      ],
                    }),
                    jsxs("div", {
                      className: "w-full sm:w-[85px] shrink-0",
                      children: [
                        jsx("label", {
                          className:
                            "block text-[11px] font-bold text-slate-700 mb-1 text-center",
                          children: l ? "قيمة العرض" : "Offer Val",
                        }),
                        jsx("input", {
                          type: "number",
                          min: "0",
                          step: "any",
                          value: V,
                          onChange: (S) => te(S.target.value),
                          placeholder: "0",
                          className:
                            "w-full bg-white border border-gray-300 text-slate-800 text-xs rounded-[5px] h-[36px] px-1 outline-none font-black text-center focus:border-[#FF6900] placeholder:text-slate-400",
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
            "bg-[#f3f4f6] px-4 py-2.5 border-t border-gray-200 flex items-center justify-between shrink-0",
          children: [
            jsxs("button", {
              type: "button",
              onClick: t,
              className:
                "flex items-center gap-1.5 px-4 h-[32px] bg-white border border-gray-300 hover:bg-slate-100 text-slate-700 rounded-[5px] text-xs font-bold transition cursor-pointer",
              children: [
                l
                  ? jsx(ArrowRight, { size: 14 })
                  : jsx(ArrowLeft, { size: 14 }),
                jsx("span", { children: l ? "إلغاء ورجوع" : "Cancel" }),
              ],
            }),
            jsxs("button", {
              type: "button",
              onClick: v,
              className:
                "flex items-center gap-1.5 px-5 h-[32px] bg-[#FF6900] hover:bg-[#e65c00] text-white rounded-[5px] text-xs font-black shadow-xs transition cursor-pointer active:scale-95",
              children: [
                jsx("span", {
                  children: l
                    ? "متابعة وعرض الأصناف"
                    : "Continue & Review Items",
                }),
                l
                  ? jsx(ArrowLeft, { size: 14 })
                  : jsx(ArrowRight, { size: 14 }),
              ],
            }),
          ],
        }),
      ],
    }),
  });
}
