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

export default function InventoryCheckCreateCanvas({
  onClose: t,
  lang: a,
  products: n,
  onSaveDraft: o,
  onSettle: l,
}) {
  const r = a === "ar",
    [i, p] = React.useState(1),
    [x, j] = React.useState(""),
    [u, y] = React.useState(""),
    [g, w] = React.useState(null),
    [k, M] = React.useState(false),
    [F, c] = React.useState([]),
    [T, se] = React.useState(null),
    [B, W] = React.useState(null),
    [f, Z] = React.useState("1"),
    [D, fe] = React.useState("book"),
    [V, te] = React.useState([]),
    [ae, _] = React.useState([]),
    [oe, ne] = React.useState([]),
    [le, b] = React.useState([]),
    [he, v] = React.useState([]),
    [S, E] = React.useState([]),
    [I, re] = React.useState([]),
    [xe, C] = React.useState(false),
    [N, q] = React.useState(""),
    [Y, de] = React.useState(false),
    [z, $] = React.useState([]),
    [H, P] = React.useState(1),
    [U, X] = React.useState(""),
    [K, G] = React.useState(""),
    [Pe, be] = React.useState(""),
    [me, pe] = React.useState(""),
    [L, A] = React.useState("ALL"),
    [Ne, Ae] = React.useState(""),
    O = () => {
      (X(""), G(""), be(""), pe(""), A("ALL"), Ae(""), P(1));
    },
    ie = React.useMemo(() => {
      const st = ["هانى", "احمد", "على"];
      return Array.from({ length: 15 }, (at, ge) => ({
        id: `ORD-${(ge + 1).toString().padStart(3, "0")}`,
        date: `2024-05-1${(ge % 9) + 1}`,
        customer: `عميل نقدي ${ge + 1}`,
        seller: st[ge % 3],
        totalAmount: Math.floor(Math.random() * 2e3) + 500,
        paid: Math.floor(Math.random() * 500),
        status: ge % 3 === 0 ? "تم التسليم" : "معلق",
        user: "أحمد محمود",
        items: [
          {
            barcode: `10001${(ge % 5) + 1}`,
            nameAr: "تي شيرت صيفي كلاسيك",
            nameEn: "Classic Summer T-Shirt",
            qty: 3,
            bookQty: 10,
            unitPrice: 85,
          },
          {
            barcode: `10002${(ge % 5) + 1}`,
            nameAr: "بنطلون جينز سليم فيت",
            nameEn: "Slim Fit Denim Jeans",
            qty: 2,
            bookQty: 8,
            unitPrice: 160,
          },
          {
            barcode: `10003${(ge % 5) + 1}`,
            nameAr: "حذاء كاجوال جلد طبيعي",
            nameEn: "Leather Casual Shoes",
            qty: 1,
            bookQty: 4,
            unitPrice: 320,
          },
        ],
      }));
    }, []),
    Me = React.useMemo(
      () =>
        ie.filter((st) => {
          if (N) {
            const at = N.toLowerCase();
            if (!(
              st.id.toLowerCase().includes(at) ||
              st.customer.toLowerCase().includes(at) ||
              st.seller.toLowerCase().includes(at) ||
              st.date.toLowerCase().includes(at) ||
              st.status.toLowerCase().includes(at) ||
              st.user.toLowerCase().includes(at) ||
              String(st.totalAmount).includes(at)
            ))
              return false;
          }
          return !(
            (U && !st.id.toLowerCase().includes(U.toLowerCase())) ||
            (K && !st.date.toLowerCase().includes(K.toLowerCase())) ||
            (Pe && !st.seller.toLowerCase().includes(Pe.toLowerCase())) ||
            (me && !String(st.totalAmount).includes(me)) ||
            (L !== "ALL" && st.status !== L) ||
            (Ne && !st.user.toLowerCase().includes(Ne.toLowerCase()))
          );
        }),
      [ie, N, U, K, Pe, me, L, Ne],
    ),
    we = React.useRef(null),
    Q = React.useRef(null),
    J = (st) => Array.from(new Set(n.map((at) => at[st]).filter(Boolean))),
    ve = React.useMemo(() => J("supplier"), [n]),
    We = React.useMemo(() => J("department"), [n]),
    Fe = React.useMemo(() => J("season"), [n]),
    Se = React.useMemo(() => J("brand"), [n]),
    Le = React.useMemo(() => J("category"), [n]),
    et = React.useMemo(() => J("subcategory"), [n]),
    qe = React.useMemo(() => J("branch"), [n]),
    Te = React.useMemo(() => {
      if (!u) return [];
      const st = u.toLowerCase().trim();
      return n
        .filter(
          (at) =>
            (at.nameAr && at.nameAr.toLowerCase().includes(st)) ||
            (at.nameEn && at.nameEn.toLowerCase().includes(st)) ||
            (at.name && at.name.toLowerCase().includes(st)) ||
            (at.barcode && at.barcode.toLowerCase().includes(st)) ||
            (at.code && at.code.toLowerCase().includes(st)),
        )
        .slice(0, 8);
    }, [u, n]),
    pt = (st, at) => {
      const ge =
          typeof st.bookQty == "number"
            ? st.bookQty
            : typeof st.quantity == "number"
              ? st.quantity
              : typeof st.stock == "number"
                ? st.stock
                : typeof st.currentStock == "number"
                  ? st.currentStock
                  : typeof st.balance == "number"
                    ? st.balance
                    : 15,
        ce = st.salePrice ?? st.sellPrice ?? st.price ?? 50,
        Ge =
          st.barcode ||
          st.code ||
          `BAR-${Math.floor(1e5 + Math.random() * 9e5)}`,
        yt = st.nameAr || st.name || "صنف جديد",
        _e = st.nameEn || st.name || "New Item";
      (c((Ze) => {
        const Et = Ze.findIndex((ht) => ht.barcode === Ge);
        if (Et >= 0) {
          const ht = [...Ze],
            Xe = ht[Et],
            ft = Xe.actualQty + at,
            Ct = ft - Xe.bookQty,
            gs = Ct * Xe.unitPrice;
          return (
            (ht[Et] = { ...Xe, actualQty: ft, diffQty: Ct, diffValue: gs }),
            ht
          );
        }
        const Be = at - ge,
          Ke = Be * ce;
        return [
          {
            id: st.id || Ge || Date.now().toString(),
            barcode: Ge,
            nameAr: yt,
            nameEn: _e,
            actualQty: at,
            bookQty: ge,
            unitPrice: ce,
            diffQty: Be,
            diffValue: Ke,
          },
          ...Ze,
        ];
      }),
        y(""),
        w(null),
        M(false),
        j(""),
        setTimeout(() => {
          we.current && we.current.focus();
        }, 50));
    },
    St = (st) => {
      (M(false),
        w(st),
        y(r ? st.nameAr || st.name : st.nameEn || st.name),
        setTimeout(() => {
          Q.current && (Q.current.focus(), Q.current.select());
        }, 50));
    },
    _t = (st) => {
      if (st.key === "Enter") {
        const at = x.trim() === "" ? 0 : parseFloat(x);
        if (!isNaN(at) && at >= 0) {
          if (g) pt(g, at);
          else if (u.trim()) {
            const ge = Te[0] || {
              id: Date.now().toString(),
              barcode: u.trim(),
              nameAr: u.trim(),
              nameEn: u.trim(),
              bookQty: 10,
              salePrice: 50,
            };
            pt(ge, at);
          }
        }
      }
    },
    zt = (st) => {
      st.key === "Enter" &&
        (Te.length > 0
          ? St(Te[0])
          : u.trim() &&
            setTimeout(() => {
              Q.current && (Q.current.focus(), Q.current.select());
            }, 50));
    },
    nt = (st) => {
      c((at) => at.filter((ge) => ge.id !== st));
    },
    Ye = (st) => {
      (W(st), Z(String(st.actualQty)));
    },
    Ue = () => {
      if (!B) return;
      const st = parseFloat(f) || 0;
      (c((at) =>
        at.map((ge) => {
          if (ge.id === B.id) {
            const ce = st - ge.bookQty,
              Ge = ce * ge.unitPrice;
            return { ...ge, actualQty: st, diffQty: ce, diffValue: Ge };
          }
          return ge;
        }),
      ),
        W(null));
    },
    Pt = () => {
      z.length !== 0 &&
        (c((st) => {
          const at = [...st];
          for (const ge of z) {
            const ce = ie.find((Ge) => Ge.id === ge);
            ce &&
              ce.items &&
              ce.items.forEach((Ge) => {
                const yt = at.findIndex((_e) => _e.barcode === Ge.barcode);
                if (yt >= 0)
                  ((at[yt].actualQty += Ge.qty),
                    (at[yt].diffQty = at[yt].actualQty - at[yt].bookQty),
                    (at[yt].diffValue = at[yt].diffQty * at[yt].unitPrice));
                else {
                  const _e = Ge.qty - Ge.bookQty,
                    Ze = _e * Ge.unitPrice;
                  at.unshift({
                    id: Ge.barcode,
                    barcode: Ge.barcode,
                    nameAr: Ge.nameAr,
                    nameEn: Ge.nameEn,
                    actualQty: Ge.qty,
                    bookQty: Ge.bookQty,
                    unitPrice: Ge.unitPrice,
                    diffQty: _e,
                    diffValue: Ze,
                  });
                }
              });
          }
          return at;
        }),
        C(false),
        $([]));
    },
    $e = React.useMemo(() => {
      let st = 0,
        at = 0,
        ge = 0,
        ce = 0,
        Ge = 0,
        yt = 0,
        _e = 0,
        Ze = 0;
      return (
        F.forEach((Et) => {
          ((st += Et.actualQty), (at += Et.bookQty));
          const Be = Et.actualQty - Et.bookQty,
            Ke = Be * Et.unitPrice;
          ((ge += Be),
            (ce += Ke),
            Be > 0
              ? ((Ge += Be), (yt += Ke))
              : Be < 0 && ((_e += Math.abs(Be)), (Ze += Math.abs(Ke))));
        }),
        {
          totalActualQty: st,
          totalBookQty: at,
          totalDiffQty: ge,
          totalDiffValue: ce,
          surplusQty: Ge,
          surplusVal: yt,
          shortageQty: _e,
          shortageVal: Ze,
        }
      );
    }, [F]);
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
                jsx("div", {
                  className:
                    "w-6 h-6 rounded-full bg-white text-[#FF6900] font-black text-xs flex items-center justify-center shadow-xs shrink-0",
                  children: i,
                }),
                jsx("h3", {
                  className: "font-black text-sm tracking-wide",
                  children: r
                    ? "انشاء جرد اصناف جديد"
                    : "Create New Inventory Check",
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
            "bg-slate-50 border-b border-gray-200 px-3 sm:px-4 py-2 shrink-0",
          children: jsxs("div", {
            className:
              "flex flex-col sm:flex-row sm:items-center justify-between gap-2",
            children: [
              jsxs("div", {
                className:
                  "flex items-center gap-1.5 sm:gap-2 overflow-x-auto py-0.5 scrollbar-none h-[30px]",
                children: [
                  jsxs("div", {
                    className: cn(
                      "h-[30px] px-2.5 rounded-[5px] flex items-center gap-1.5 transition select-none whitespace-nowrap text-xs",
                      i === 1
                        ? "bg-[#FF6900] text-white font-black shadow-xs"
                        : "bg-white text-slate-600 font-bold border border-gray-200 hover:bg-slate-100",
                    ),
                    children: [
                      jsx("span", {
                        className: cn(
                          "flex items-center justify-center rounded-full font-black",
                          i === 1
                            ? "w-5 h-5 bg-white text-[#FF6900] text-[11px]"
                            : "w-4 h-4 bg-slate-200 text-slate-600 text-[10px]",
                        ),
                        children: "1",
                      }),
                      jsx("span", {
                        className: "text-[10.5px]",
                        children: r
                          ? "ادخل الجرد الفعلى للاصناف"
                          : "Enter Actual Inventory",
                      }),
                    ],
                  }),
                  jsx("span", {
                    className: "text-slate-300 text-xs",
                    children: "»",
                  }),
                  jsxs("div", {
                    className: cn(
                      "h-[30px] px-2.5 rounded-[5px] flex items-center gap-1.5 transition select-none whitespace-nowrap text-xs",
                      i === 2
                        ? "bg-[#FF6900] text-white font-black shadow-xs"
                        : "bg-white text-slate-600 font-bold border border-gray-200 hover:bg-slate-100",
                    ),
                    children: [
                      jsx("span", {
                        className: cn(
                          "flex items-center justify-center rounded-full font-black",
                          i === 2
                            ? "w-5 h-5 bg-white text-[#FF6900] text-[11px]"
                            : "w-4 h-4 bg-slate-200 text-slate-600 text-[10px]",
                        ),
                        children: "2",
                      }),
                      jsx("span", {
                        className: "text-[10.5px]",
                        children: r
                          ? "مقارنه الارصده الفعليه بالدفترى"
                          : "Compare Actual vs Book",
                      }),
                    ],
                  }),
                  jsx("span", {
                    className: "text-slate-300 text-xs",
                    children: "»",
                  }),
                  jsxs("div", {
                    className: cn(
                      "h-[30px] px-2.5 rounded-[5px] flex items-center gap-1.5 transition select-none whitespace-nowrap text-xs",
                      i === 3
                        ? "bg-[#FF6900] text-white font-black shadow-xs"
                        : "bg-white text-slate-600 font-bold border border-gray-200 hover:bg-slate-100",
                    ),
                    children: [
                      jsx("span", {
                        className: cn(
                          "flex items-center justify-center rounded-full font-black",
                          i === 3
                            ? "w-5 h-5 bg-white text-[#FF6900] text-[11px]"
                            : "w-4 h-4 bg-slate-200 text-slate-600 text-[10px]",
                        ),
                        children: "3",
                      }),
                      jsx("span", {
                        className: "text-[10.5px]",
                        children: r ? "تسويه الفروقات والحفظ" : "Settle & Save",
                      }),
                    ],
                  }),
                ],
              }),
              i === 1 &&
                jsxs("button", {
                  type: "button",
                  onClick: () => C(true),
                  className:
                    "h-[30px] bg-[#FF6900] hover:bg-[#e65c00] text-white text-[11px] font-black px-3.5 rounded-[5px] flex items-center justify-center gap-1.5 transition shadow-xs cursor-pointer shrink-0 self-start sm:self-auto active:scale-95",
                  children: [
                    jsx(Download, {
                      size: 13,
                      className: "text-white stroke-[2.5]",
                    }),
                    jsx("span", {
                      children: r
                        ? "تحميل الاصناف من اوردر"
                        : "Load Items from Order",
                    }),
                  ],
                }),
            ],
          }),
        }),
        i === 1 &&
          jsx("div", {
            className:
              "bg-slate-50 border-b border-gray-300 p-3 sm:px-4 sm:py-3 shrink-0",
            children: jsxs("div", {
              className:
                "flex flex-col sm:flex-row items-stretch sm:items-end gap-3 w-full",
              children: [
                jsxs("div", {
                  className: "flex-1 relative",
                  children: [
                    jsx("label", {
                      className:
                        "block text-[11px] font-bold text-slate-700 mb-1",
                      children: r
                        ? "بحث بالباركود أو اسم الصنف"
                        : "Search by barcode or item name",
                    }),
                    jsxs("div", {
                      className: "relative",
                      children: [
                        jsx("input", {
                          ref: we,
                          type: "text",
                          value: u,
                          onChange: (st) => {
                            (y(st.target.value), M(true));
                          },
                          onKeyDown: zt,
                          onFocus: () => M(true),
                          placeholder: r
                            ? "اكتب اسم الصنف أو الباركود ثم اضغط Enter..."
                            : "Type item name or barcode...",
                          className:
                            "w-full bg-white border border-gray-300 rounded-[5px] h-[34px] rtl:pl-8 rtl:pr-8 ltr:pr-8 ltr:pl-8 text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900]",
                        }),
                        jsx(Search, {
                          size: 14,
                          className:
                            "absolute top-2.5 rtl:right-2.5 ltr:left-2.5 text-slate-400",
                        }),
                        u &&
                          jsx("button", {
                            type: "button",
                            onClick: () => {
                              (y(""), w(null));
                            },
                            className:
                              "absolute top-2.5 rtl:left-2.5 ltr:right-2.5 text-slate-400 hover:text-red-500",
                            children: jsx(XIcon, { size: 14 }),
                          }),
                      ],
                    }),
                    k &&
                      Te.length > 0 &&
                      jsx("div", {
                        className:
                          "absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-[8px] shadow-xl max-h-56 overflow-y-auto",
                        children: Te.map((st) => {
                          const at =
                            typeof st.quantity == "number"
                              ? st.quantity
                              : typeof st.stock == "number"
                                ? st.stock
                                : typeof st.currentStock == "number"
                                  ? st.currentStock
                                  : typeof st.balance == "number"
                                    ? st.balance
                                    : 15;
                          return jsxs(
                            "div",
                            {
                              onClick: () => St(st),
                              className:
                                "p-2 border-b border-gray-100 hover:bg-orange-50 cursor-pointer flex items-center justify-between text-xs",
                              children: [
                                jsxs("div", {
                                  children: [
                                    jsx("div", {
                                      className: "font-bold text-slate-800",
                                      children: r
                                        ? st.nameAr || st.name
                                        : st.nameEn || st.name,
                                    }),
                                    jsxs("div", {
                                      className:
                                        "text-[10px] text-slate-400 font-mono flex items-center gap-2",
                                      children: [
                                        jsx("span", {
                                          children:
                                            st.barcode || st.code || "—",
                                        }),
                                        jsx("span", { children: "•" }),
                                        jsx("span", {
                                          children: r
                                            ? `الرصيد الدفتري: ${at}`
                                            : `Book Stock: ${at}`,
                                        }),
                                      ],
                                    }),
                                  ],
                                }),
                                jsx("div", {
                                  className:
                                    "font-mono font-bold text-[#FF6900]",
                                  children: r ? "اختيار الصنف" : "Select",
                                }),
                              ],
                            },
                            st.id || st.barcode,
                          );
                        }),
                      }),
                  ],
                }),
                jsxs("div", {
                  className: "w-full sm:w-[95px] shrink-0",
                  children: [
                    jsx("label", {
                      className:
                        "block text-[11px] font-bold text-slate-700 mb-1 text-center",
                      children: r ? "الكمية" : "Quantity",
                    }),
                    jsx("input", {
                      ref: Q,
                      type: "number",
                      min: "0",
                      step: "any",
                      value: x,
                      onChange: (st) => j(st.target.value),
                      onKeyDown: _t,
                      placeholder: "0",
                      className:
                        "w-full bg-white border border-gray-300 rounded-[5px] h-[34px] px-1 text-xs font-black text-slate-800 outline-none focus:border-[#FF6900] text-center placeholder:text-slate-400 placeholder:font-bold",
                    }),
                  ],
                }),
              ],
            }),
          }),
        i === 2 &&
          jsx("div", {
            className:
              "flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-slate-50/50 flex flex-col items-center justify-start",
            children: jsxs("div", {
              className:
                "w-full max-w-4xl bg-white rounded-xl border border-gray-300 shadow-sm p-4 sm:p-6 space-y-5",
              children: [
                jsxs("div", {
                  className: "border-b border-gray-200 pb-3",
                  children: [
                    jsx("h4", {
                      className: "text-sm font-black text-slate-800",
                      children: r
                        ? "معايير مقارنة الأرصدة الفعلية بالدفترية"
                        : "Actual vs Book Balance Comparison Criteria",
                    }),
                    jsx("p", {
                      className: "text-xs text-slate-500 mt-1",
                      children: r
                        ? "حدد نطاق مقارنة الجرد: مقارنة الأصناف التي تم إدخالها فقط أو مقارنتها بكافة أصناف فئات محددة في النظام"
                        : "Specify the comparison scope: compare entered items only or include all items in selected categories",
                    }),
                  ],
                }),
                jsxs("div", {
                  className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
                  children: [
                    jsxs("label", {
                      className: cn(
                        "flex items-center gap-3 p-3.5 rounded-lg border cursor-pointer transition select-none",
                        D === "book"
                          ? "border-[#FF6900] bg-orange-50/40 text-slate-900 shadow-2xs"
                          : "border-gray-200 bg-white hover:bg-slate-50 text-slate-700",
                      ),
                      children: [
                        jsx("input", {
                          type: "radio",
                          name: "compareMode",
                          value: "book",
                          checked: D === "book",
                          onChange: () => fe("book"),
                          className: "w-4 h-4 accent-[#FF6900] cursor-pointer",
                        }),
                        jsxs("div", {
                          className: "flex flex-col",
                          children: [
                            jsx("span", {
                              className: "font-black text-xs",
                              children: r
                                ? "مقارنه الاصناف المدخله بارصدتها الدفتريه فقط"
                                : "Compare entered items with their book balances only",
                            }),
                            jsx("span", {
                              className: "text-[11px] text-slate-400 mt-0.5",
                              children: r
                                ? "(الافتراضي النشط - الأصناف المدخلة فقط)"
                                : "(Default active - entered items only)",
                            }),
                          ],
                        }),
                      ],
                    }),
                    jsxs("label", {
                      className: cn(
                        "flex items-center gap-3 p-3.5 rounded-lg border cursor-pointer transition select-none",
                        D === "custom"
                          ? "border-[#FF6900] bg-orange-50/40 text-slate-900 shadow-2xs"
                          : "border-gray-200 bg-white hover:bg-slate-50 text-slate-700",
                      ),
                      children: [
                        jsx("input", {
                          type: "radio",
                          name: "compareMode",
                          value: "custom",
                          checked: D === "custom",
                          onChange: () => fe("custom"),
                          className: "w-4 h-4 accent-[#FF6900] cursor-pointer",
                        }),
                        jsxs("div", {
                          className: "flex flex-col",
                          children: [
                            jsx("span", {
                              className: "font-black text-xs",
                              children: r
                                ? "مقارنه الاصناف المدخله بفئات مخصصه"
                                : "Compare entered items with custom categories",
                            }),
                            jsx("span", {
                              className: "text-[11px] text-slate-400 mt-0.5",
                              children: r
                                ? "(تفعيل الفلاتر لاختيار فئات محددة)"
                                : "(Enable filters for specific categories)",
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                jsxs("div", {
                  className: "space-y-2 pt-2",
                  children: [
                    jsxs("div", {
                      className: "flex items-center justify-between",
                      children: [
                        jsx("span", {
                          className: "text-xs font-bold text-slate-700",
                          children: r
                            ? "فلاتر وتصنيفات المقارنة المخصصة:"
                            : "Custom Comparison Category Filters:",
                        }),
                        D !== "custom" &&
                          jsx("span", {
                            className:
                              "text-[11px] text-amber-600 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-[4px] font-bold",
                            children: r
                              ? "غير نشطة - اختر «مقارنه بفئات مخصصه» للتفعيل"
                              : "Inactive - choose custom categories to enable",
                          }),
                      ],
                    }),
                    jsxs("div", {
                      className: cn(
                        "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 transition-all duration-200 p-3 rounded-lg border bg-slate-50/50",
                        D !== "custom"
                          ? "opacity-50 pointer-events-none border-dashed border-gray-300"
                          : "border-gray-200",
                      ),
                      children: [
                        jsx(StudioCheckMultiSelect, {
                          label: r ? "اختر المورد" : "Select Supplier",
                          options: ve,
                          selected: V,
                          onChange: te,
                          isAr: r,
                          disabled: D !== "custom",
                        }),
                        jsx(StudioCheckMultiSelect, {
                          label: r ? "اختر القسم" : "Select Department",
                          options: We,
                          selected: ae,
                          onChange: _,
                          isAr: r,
                          disabled: D !== "custom",
                        }),
                        jsx(StudioCheckMultiSelect, {
                          label: r ? "اختر الموسم" : "Select Season",
                          options: Fe,
                          selected: oe,
                          onChange: ne,
                          isAr: r,
                          disabled: D !== "custom",
                        }),
                        jsx(StudioCheckMultiSelect, {
                          label: r ? "اختر البراند" : "Select Brand",
                          options: Se,
                          selected: le,
                          onChange: b,
                          isAr: r,
                          disabled: D !== "custom",
                        }),
                        jsx(StudioCheckMultiSelect, {
                          label: r ? "اختر مجموعة الصنف" : "Select Category",
                          options: Le,
                          selected: he,
                          onChange: v,
                          isAr: r,
                          disabled: D !== "custom",
                        }),
                        jsx(StudioCheckMultiSelect, {
                          label: r ? "اختر بند الصنف" : "Select Subcategory",
                          options: et,
                          selected: S,
                          onChange: E,
                          isAr: r,
                          disabled: D !== "custom",
                        }),
                        jsx(StudioCheckMultiSelect, {
                          label: r ? "اختر مكان الصنف" : "Select Location",
                          options: qe,
                          selected: I,
                          onChange: re,
                          isAr: r,
                          disabled: D !== "custom",
                        }),
                      ],
                    }),
                  ],
                }),
                jsxs("div", {
                  className:
                    "bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800 flex items-center justify-between",
                  children: [
                    jsx("span", {
                      children: r
                        ? "عند الضغط على «التالي»، سيعاود جدول الأصناف بالظهور محملاً ببيانات المقارنة والإجماليات وصافي الفروقات."
                        : "Upon clicking 'Next', the items table will reappear loaded with comparison balances and differences.",
                    }),
                    jsx("span", {
                      className: "font-bold text-blue-900 shrink-0",
                      children: r
                        ? `(الأصناف المدخلة: ${F.length})`
                        : `(Entered Items: ${F.length})`,
                    }),
                  ],
                }),
              ],
            }),
          }),
        (i === 1 || i === 3) &&
          jsx("div", {
            className: "flex-1 min-h-0 overflow-y-auto p-3 sm:p-4 bg-white",
            onClick: () => se(null),
            children:
              F.length === 0
                ? jsxs("div", {
                    className:
                      "flex flex-col items-center justify-center h-full min-h-[220px] border-2 border-dashed border-gray-200 rounded-xl text-slate-400 bg-slate-50/50",
                    children: [
                      jsx(FileText, {
                        size: 40,
                        className: "mb-2 text-slate-300 stroke-[1.5]",
                      }),
                      jsx("p", {
                        className: "text-xs font-bold text-slate-600",
                        children: r
                          ? "لم يتم إدخال أصناف جرد بعد"
                          : "No inventory items entered yet",
                      }),
                      jsx("p", {
                        className: "text-[11px] text-slate-400 mt-1",
                        children: r
                          ? "ابحث عن الصنف بالباركود أو الاسم، أو اضغط زر «ادخال الاصناف من اوردر»"
                          : "Search item by barcode or name, or click 'Import Items from Order'",
                      }),
                    ],
                  })
                : jsxs(Fragment, {
                    children: [
                      i === 1 &&
                        jsxs(Fragment, {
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
                                          className:
                                            "py-2 px-3 text-center w-[160px]",
                                          children: r
                                            ? "باركود الصنف"
                                            : "Barcode",
                                        }),
                                        jsx("th", {
                                          className: "py-2 px-3",
                                          children: r
                                            ? "اسم الصنف"
                                            : "Item Name",
                                        }),
                                        jsx("th", {
                                          className:
                                            "py-2 px-3 text-center w-[150px]",
                                          children: r
                                            ? "كميه الجرد الفعليه"
                                            : "Actual Qty",
                                        }),
                                        jsx("th", {
                                          className:
                                            "py-2 px-3 text-center w-[85px]",
                                          children: r ? "الإجراءات" : "Actions",
                                        }),
                                      ],
                                    }),
                                  }),
                                  jsx("tbody", {
                                    className:
                                      "divide-y divide-gray-200 bg-white",
                                    children: F.map((st) =>
                                      jsxs(
                                        "tr",
                                        {
                                          className:
                                            "hover:bg-orange-50/20 transition h-[40px]",
                                          children: [
                                            jsx("td", {
                                              className:
                                                "py-2 px-3 text-center font-mono text-slate-600 font-bold",
                                              children: st.barcode,
                                            }),
                                            jsx("td", {
                                              className:
                                                "py-2 px-3 font-bold text-slate-800",
                                              children: r
                                                ? st.nameAr
                                                : st.nameEn,
                                            }),
                                            jsx("td", {
                                              className:
                                                "py-2 px-3 text-center font-mono font-black text-slate-800 text-sm",
                                              children: st.actualQty,
                                            }),
                                            jsx("td", {
                                              className:
                                                "py-2 px-3 text-center",
                                              children: jsxs("div", {
                                                className:
                                                  "flex items-center justify-center gap-1.5",
                                                children: [
                                                  jsx("button", {
                                                    type: "button",
                                                    onClick: () => Ye(st),
                                                    className:
                                                      "p-1 hover:text-[#FF6900] text-slate-400 cursor-pointer transition rounded-[3px] hover:bg-orange-50",
                                                    title: r
                                                      ? "تعديل الكمية"
                                                      : "Edit Qty",
                                                    children: jsx(Pen, {
                                                      size: 13,
                                                    }),
                                                  }),
                                                  jsx("button", {
                                                    type: "button",
                                                    onClick: () => nt(st.id),
                                                    className:
                                                      "p-1 hover:text-red-600 text-slate-400 cursor-pointer transition rounded-[3px] hover:bg-red-50",
                                                    title: r
                                                      ? "حذف سطر الصنف"
                                                      : "Delete Row",
                                                    children: jsx(Trash2, {
                                                      size: 13,
                                                    }),
                                                  }),
                                                ],
                                              }),
                                            }),
                                          ],
                                        },
                                        st.id,
                                      ),
                                    ),
                                  }),
                                ],
                              }),
                            }),
                            jsx("div", {
                              className: "block sm:hidden space-y-2.5",
                              children: F.map((st) =>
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
                                                children: r
                                                  ? st.nameAr
                                                  : st.nameEn,
                                              }),
                                              jsx("div", {
                                                className:
                                                  "flex items-center gap-2 mt-0.5 text-[10.5px] font-mono text-slate-500",
                                                children: jsx("span", {
                                                  children: st.barcode,
                                                }),
                                              }),
                                            ],
                                          }),
                                          jsxs("div", {
                                            className: "relative shrink-0",
                                            onClick: (at) =>
                                              at.stopPropagation(),
                                            children: [
                                              jsx("button", {
                                                type: "button",
                                                onClick: (at) => {
                                                  (at.stopPropagation(),
                                                    se(
                                                      T === st.id
                                                        ? null
                                                        : st.id,
                                                    ));
                                                },
                                                className: cn(
                                                  "w-7 h-7 rounded-[4px] flex items-center justify-center transition cursor-pointer",
                                                  T === st.id
                                                    ? "bg-orange-50 text-[#FF6900] border border-[#FF6900]"
                                                    : "text-slate-400 hover:text-slate-700 hover:bg-slate-100",
                                                ),
                                                children: jsx(
                                                  EllipsisVertical,
                                                  { size: 15 },
                                                ),
                                              }),
                                              T === st.id &&
                                                jsxs("div", {
                                                  className:
                                                    "absolute ltr:right-0 rtl:left-0 top-8 z-30 w-32 bg-white rounded-lg shadow-xl border border-gray-200 py-1 text-xs font-bold divide-y divide-gray-100 animate-in fade-in zoom-in-95 duration-100",
                                                  children: [
                                                    jsxs("button", {
                                                      type: "button",
                                                      onClick: () => {
                                                        (se(null), Ye(st));
                                                      },
                                                      className:
                                                        "w-full px-3 py-1.5 flex items-center gap-2 text-slate-700 hover:bg-orange-50 hover:text-[#FF6900] text-start transition cursor-pointer",
                                                      children: [
                                                        jsx(Pen, { size: 13 }),
                                                        jsx("span", {
                                                          children: r
                                                            ? "تعديل الكمية"
                                                            : "Edit Qty",
                                                        }),
                                                      ],
                                                    }),
                                                    jsxs("button", {
                                                      type: "button",
                                                      onClick: () => {
                                                        (se(null), nt(st.id));
                                                      },
                                                      className:
                                                        "w-full px-3 py-1.5 flex items-center gap-2 text-red-600 hover:bg-red-50 text-start transition cursor-pointer",
                                                      children: [
                                                        jsx(Trash2, {
                                                          size: 13,
                                                        }),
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
                                          "bg-slate-50 p-2 rounded-[5px] border border-gray-150 flex items-center justify-between",
                                        children: [
                                          jsx("span", {
                                            className:
                                              "text-[11px] text-slate-500 font-bold",
                                            children: r
                                              ? "كميه الجرد الفعليه"
                                              : "Actual Qty",
                                          }),
                                          jsx("span", {
                                            className:
                                              "font-mono text-sm font-black text-slate-800",
                                            children: st.actualQty,
                                          }),
                                        ],
                                      }),
                                    ],
                                  },
                                  st.id,
                                ),
                              ),
                            }),
                          ],
                        }),
                      i === 3 &&
                        jsxs(Fragment, {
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
                                          className:
                                            "py-2 px-3 text-center w-[130px]",
                                          children: r
                                            ? "باركود الصنف"
                                            : "Barcode",
                                        }),
                                        jsx("th", {
                                          className: "py-2 px-3",
                                          children: r
                                            ? "اسم الصنف"
                                            : "Item Name",
                                        }),
                                        jsx("th", {
                                          className:
                                            "py-2 px-3 text-center w-[120px]",
                                          children: r
                                            ? "كميه الجرد الفعليه"
                                            : "Actual Qty",
                                        }),
                                        jsx("th", {
                                          className:
                                            "py-2 px-3 text-center w-[110px]",
                                          children: r
                                            ? "العدد الدفترى"
                                            : "Book Balance",
                                        }),
                                        jsx("th", {
                                          className:
                                            "py-2 px-3 text-center w-[110px]",
                                          children: r
                                            ? "الفرق / كميه"
                                            : "Diff Qty",
                                        }),
                                        jsx("th", {
                                          className:
                                            "py-2 px-3 text-center w-[120px]",
                                          children: r
                                            ? "الفرق / قيمه"
                                            : "Diff Value",
                                        }),
                                        jsx("th", {
                                          className:
                                            "py-2 px-3 text-center w-[75px]",
                                          children: r ? "الإجراءات" : "Actions",
                                        }),
                                      ],
                                    }),
                                  }),
                                  jsx("tbody", {
                                    className:
                                      "divide-y divide-gray-200 bg-white",
                                    children: F.map((st) => {
                                      const at = st.actualQty - st.bookQty,
                                        ge = at * st.unitPrice;
                                      return jsxs(
                                        "tr",
                                        {
                                          className:
                                            "hover:bg-orange-50/20 transition h-[40px]",
                                          children: [
                                            jsx("td", {
                                              className:
                                                "py-2 px-3 text-center font-mono text-slate-600 font-bold",
                                              children: st.barcode,
                                            }),
                                            jsx("td", {
                                              className:
                                                "py-2 px-3 font-bold text-slate-800",
                                              children: r
                                                ? st.nameAr
                                                : st.nameEn,
                                            }),
                                            jsx("td", {
                                              className:
                                                "py-2 px-3 text-center font-mono font-black text-slate-800 text-sm",
                                              children: st.actualQty,
                                            }),
                                            jsx("td", {
                                              className:
                                                "py-2 px-3 text-center font-mono font-bold text-slate-600",
                                              children: st.bookQty,
                                            }),
                                            jsx("td", {
                                              className: cn(
                                                "py-2 px-3 text-center font-mono font-black text-sm",
                                                at < 0
                                                  ? "text-red-500"
                                                  : at > 0
                                                    ? "text-emerald-600"
                                                    : "text-slate-500",
                                              ),
                                              children: at > 0 ? `+${at}` : at,
                                            }),
                                            jsxs("td", {
                                              className: cn(
                                                "py-2 px-3 text-center font-mono font-black text-sm",
                                                ge < 0
                                                  ? "text-red-500"
                                                  : ge > 0
                                                    ? "text-emerald-600"
                                                    : "text-slate-500",
                                              ),
                                              children: [
                                                ge > 0
                                                  ? `+${ge.toFixed(2)}`
                                                  : ge.toFixed(2),
                                                " ",
                                                r ? "ج.م" : "EGP",
                                              ],
                                            }),
                                            jsx("td", {
                                              className:
                                                "py-2 px-3 text-center",
                                              children: jsxs("div", {
                                                className:
                                                  "flex items-center justify-center gap-1.5",
                                                children: [
                                                  jsx("button", {
                                                    type: "button",
                                                    onClick: () => Ye(st),
                                                    className:
                                                      "p-1 hover:text-[#FF6900] text-slate-400 cursor-pointer transition rounded-[3px] hover:bg-orange-50",
                                                    title: r
                                                      ? "تعديل الكمية"
                                                      : "Edit Qty",
                                                    children: jsx(Pen, {
                                                      size: 13,
                                                    }),
                                                  }),
                                                  jsx("button", {
                                                    type: "button",
                                                    onClick: () => nt(st.id),
                                                    className:
                                                      "p-1 hover:text-red-600 text-slate-400 cursor-pointer transition rounded-[3px] hover:bg-red-50",
                                                    title: r
                                                      ? "حذف سطر الصنف"
                                                      : "Delete Row",
                                                    children: jsx(Trash2, {
                                                      size: 13,
                                                    }),
                                                  }),
                                                ],
                                              }),
                                            }),
                                          ],
                                        },
                                        st.id,
                                      );
                                    }),
                                  }),
                                  jsx("tfoot", {
                                    className:
                                      "bg-gray-100 font-bold border-t-2 border-gray-300 select-none",
                                    children: jsxs("tr", {
                                      className: "h-[40px]",
                                      children: [
                                        jsx("td", {
                                          colSpan: 2,
                                          className:
                                            "py-2 px-4 text-center font-black text-slate-800 bg-gray-200",
                                          children: r ? "إجماليات" : "Totals",
                                        }),
                                        jsx("td", {
                                          className:
                                            "py-2 px-3 text-center font-mono font-black text-slate-900 text-sm",
                                          children: $e.totalActualQty,
                                        }),
                                        jsx("td", {
                                          className:
                                            "py-2 px-3 text-center font-mono font-black text-slate-700",
                                          children: $e.totalBookQty,
                                        }),
                                        jsx("td", {
                                          className: cn(
                                            "py-2 px-3 text-center font-mono font-black text-sm",
                                            $e.totalDiffQty < 0
                                              ? "text-red-600"
                                              : $e.totalDiffQty > 0
                                                ? "text-emerald-600"
                                                : "text-slate-700",
                                          ),
                                          children:
                                            $e.totalDiffQty > 0
                                              ? `+${$e.totalDiffQty}`
                                              : $e.totalDiffQty,
                                        }),
                                        jsxs("td", {
                                          className: cn(
                                            "py-2 px-3 text-center font-mono font-black text-sm",
                                            $e.totalDiffValue < 0
                                              ? "text-red-600"
                                              : $e.totalDiffValue > 0
                                                ? "text-emerald-600"
                                                : "text-slate-700",
                                          ),
                                          children: [
                                            $e.totalDiffValue > 0
                                              ? `+${$e.totalDiffValue.toFixed(2)}`
                                              : $e.totalDiffValue.toFixed(2),
                                            " ",
                                            r ? "ج.م" : "EGP",
                                          ],
                                        }),
                                        jsx("td", {
                                          className: "py-2 px-3 text-center",
                                        }),
                                      ],
                                    }),
                                  }),
                                ],
                              }),
                            }),
                            jsx("div", {
                              className: "block sm:hidden space-y-2.5",
                              children: F.map((st) => {
                                const at = st.actualQty - st.bookQty,
                                  ge = at * st.unitPrice;
                                return jsxs(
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
                                                children: r
                                                  ? st.nameAr
                                                  : st.nameEn,
                                              }),
                                              jsx("div", {
                                                className:
                                                  "flex items-center gap-2 mt-0.5 text-[10.5px] font-mono text-slate-500",
                                                children: jsx("span", {
                                                  children: st.barcode,
                                                }),
                                              }),
                                            ],
                                          }),
                                          jsxs("div", {
                                            className: "relative shrink-0",
                                            onClick: (ce) =>
                                              ce.stopPropagation(),
                                            children: [
                                              jsx("button", {
                                                type: "button",
                                                onClick: (ce) => {
                                                  (ce.stopPropagation(),
                                                    se(
                                                      T === st.id
                                                        ? null
                                                        : st.id,
                                                    ));
                                                },
                                                className: cn(
                                                  "w-7 h-7 rounded-[4px] flex items-center justify-center transition cursor-pointer",
                                                  T === st.id
                                                    ? "bg-orange-50 text-[#FF6900] border border-[#FF6900]"
                                                    : "text-slate-400 hover:text-slate-700 hover:bg-slate-100",
                                                ),
                                                children: jsx(
                                                  EllipsisVertical,
                                                  { size: 15 },
                                                ),
                                              }),
                                              T === st.id &&
                                                jsxs("div", {
                                                  className:
                                                    "absolute ltr:right-0 rtl:left-0 top-8 z-30 w-32 bg-white rounded-lg shadow-xl border border-gray-200 py-1 text-xs font-bold divide-y divide-gray-100 animate-in fade-in zoom-in-95 duration-100",
                                                  children: [
                                                    jsxs("button", {
                                                      type: "button",
                                                      onClick: () => {
                                                        (se(null), Ye(st));
                                                      },
                                                      className:
                                                        "w-full px-3 py-1.5 flex items-center gap-2 text-slate-700 hover:bg-orange-50 hover:text-[#FF6900] text-start transition cursor-pointer",
                                                      children: [
                                                        jsx(Pen, { size: 13 }),
                                                        jsx("span", {
                                                          children: r
                                                            ? "تعديل الكمية"
                                                            : "Edit Qty",
                                                        }),
                                                      ],
                                                    }),
                                                    jsxs("button", {
                                                      type: "button",
                                                      onClick: () => {
                                                        (se(null), nt(st.id));
                                                      },
                                                      className:
                                                        "w-full px-3 py-1.5 flex items-center gap-2 text-red-600 hover:bg-red-50 text-start transition cursor-pointer",
                                                      children: [
                                                        jsx(Trash2, {
                                                          size: 13,
                                                        }),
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
                                                  ? "كميه الجرد الفعليه"
                                                  : "Actual Qty",
                                              }),
                                              jsx("span", {
                                                className:
                                                  "font-mono text-sm font-black text-slate-800",
                                                children: st.actualQty,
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
                                                  ? "العدد الدفترى"
                                                  : "Book Balance",
                                              }),
                                              jsx("span", {
                                                className:
                                                  "font-mono text-sm font-bold text-slate-700",
                                                children: st.bookQty,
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
                                                  ? "الفرق / كميه"
                                                  : "Diff Qty",
                                              }),
                                              jsx("span", {
                                                className: cn(
                                                  "font-mono text-xs font-black",
                                                  at < 0
                                                    ? "text-red-500"
                                                    : at > 0
                                                      ? "text-emerald-600"
                                                      : "text-slate-600",
                                                ),
                                                children:
                                                  at > 0 ? `+${at}` : at,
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
                                                  ? "الفرق / قيمه"
                                                  : "Diff Value",
                                              }),
                                              jsx("span", {
                                                className: cn(
                                                  "font-mono text-xs font-black",
                                                  ge < 0
                                                    ? "text-red-500"
                                                    : ge > 0
                                                      ? "text-emerald-600"
                                                      : "text-slate-600",
                                                ),
                                                children:
                                                  ge > 0
                                                    ? `+${ge.toFixed(2)}`
                                                    : ge.toFixed(2),
                                              }),
                                            ],
                                          }),
                                        ],
                                      }),
                                    ],
                                  },
                                  st.id,
                                );
                              }),
                            }),
                          ],
                        }),
                    ],
                  }),
          }),
        jsxs("div", {
          className:
            "bg-[#f3f4f6] px-4 py-2 border-t border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0",
          children: [
            jsxs("div", {
              className:
                "flex flex-wrap items-center gap-2 sm:gap-2.5 text-xs font-bold text-slate-700",
              children: [
                i === 1 &&
                  jsxs("div", {
                    className:
                      "h-[32px] px-3 bg-white border border-gray-300 rounded-[5px] flex items-center gap-2 shadow-2xs",
                    children: [
                      jsx("span", {
                        className: "text-slate-600 text-[12px] font-bold",
                        children: r
                          ? "إجمالي عدد القطع :"
                          : "Total Pieces Qty:",
                      }),
                      jsx("span", {
                        className:
                          "font-mono font-black text-[#FF6900] text-[13px]",
                        children: $e.totalActualQty,
                      }),
                      jsxs("span", {
                        className: "text-slate-400 text-[11px] font-normal",
                        children: [
                          "(",
                          r ? `الأصناف: ${F.length}` : `Items: ${F.length}`,
                          ")",
                        ],
                      }),
                    ],
                  }),
                i === 2 &&
                  jsxs("div", {
                    className:
                      "h-[32px] px-3 bg-white border border-gray-300 rounded-[5px] flex items-center gap-2 shadow-2xs",
                    children: [
                      jsx("span", {
                        className: "text-slate-600 text-[12px] font-bold",
                        children: r
                          ? "إجمالي الأصناف المدخلة:"
                          : "Entered Items:",
                      }),
                      jsx("span", {
                        className:
                          "font-mono font-black text-[#FF6900] text-[13px]",
                        children: F.length,
                      }),
                      jsxs("span", {
                        className: "text-slate-400 text-[11px] font-normal",
                        children: [
                          "(",
                          r
                            ? `إجمالي القطع: ${$e.totalActualQty}`
                            : `Total Qty: ${$e.totalActualQty}`,
                          ")",
                        ],
                      }),
                    ],
                  }),
                i === 3 &&
                  jsxs("div", {
                    className:
                      "h-[32px] px-3 bg-white border border-gray-300 rounded-[5px] flex items-center gap-1.5 text-slate-700 text-[12px] font-bold shadow-2xs font-['Cairo',sans-serif]",
                    children: [
                      jsx("span", {
                        className: "text-slate-600 font-bold",
                        children: r ? "صافي الفرق:" : "Net Diff:",
                      }),
                      jsxs("span", {
                        className: cn(
                          "font-black text-[12.5px] font-['Cairo',sans-serif]",
                          $e.totalDiffValue < 0
                            ? "text-red-600"
                            : $e.totalDiffValue > 0
                              ? "text-emerald-600"
                              : "text-slate-700",
                        ),
                        children: [
                          $e.totalDiffValue > 0
                            ? `+${$e.totalDiffValue.toFixed(2)}`
                            : $e.totalDiffValue.toFixed(2),
                          " ",
                          r ? "ج.م" : "EGP",
                        ],
                      }),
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
                      ? jsx(ChevronRight, { size: 14 })
                      : jsx(ChevronLeft, { size: 14 }),
                    jsx("span", {
                      className: "hidden sm:inline",
                      children: r ? "إلغاء ورجوع" : "Cancel",
                    }),
                    jsx("span", {
                      className: "sm:hidden inline",
                      children: r ? "إلغاء" : "Cancel",
                    }),
                  ],
                }),
                i > 1 &&
                  jsxs("button", {
                    type: "button",
                    onClick: () => p(i - 1),
                    className:
                      "flex items-center gap-1.5 px-3 sm:px-4 h-[32px] bg-white border border-gray-300 hover:bg-slate-100 text-slate-700 rounded-[5px] text-xs font-bold transition cursor-pointer",
                    children: [
                      r
                        ? jsx(ChevronRight, { size: 14 })
                        : jsx(ChevronLeft, { size: 14 }),
                      jsx("span", { children: r ? "السابق" : "Previous" }),
                    ],
                  }),
                i < 3 &&
                  jsxs("button", {
                    type: "button",
                    disabled: F.length === 0,
                    onClick: () => p(i + 1),
                    className:
                      "flex items-center justify-center gap-1.5 px-4 sm:px-5 h-[32px] bg-[#FF6900] hover:bg-[#e65c00] disabled:opacity-50 text-white rounded-[5px] text-xs font-black shadow-xs transition cursor-pointer active:scale-95",
                    children: [
                      jsx("span", { children: r ? "التالي" : "Next" }),
                      r
                        ? jsx(ChevronLeft, { size: 14 })
                        : jsx(ChevronRight, { size: 14 }),
                    ],
                  }),
                i === 3 &&
                  jsxs(Fragment, {
                    children: [
                      jsx("button", {
                        type: "button",
                        onClick: () => {
                          (o && o(F), t());
                        },
                        className:
                          "flex items-center gap-1.5 px-3 sm:px-4 h-[32px] bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-[5px] text-xs font-bold transition cursor-pointer",
                        children: jsx("span", {
                          children: r ? "حفظ كـ مسودة" : "Save as Draft",
                        }),
                      }),
                      jsxs("button", {
                        type: "button",
                        onClick: () => {
                          (l && l(F), t());
                        },
                        className:
                          "flex items-center gap-1.5 px-4 sm:px-5 h-[32px] bg-[#FF6900] hover:bg-[#e65c00] text-white rounded-[5px] text-xs font-black shadow-xs transition cursor-pointer active:scale-95",
                        children: [
                          jsx(Check, { size: 14, className: "stroke-[3]" }),
                          jsx("span", {
                            children: r ? "تسوية الآن" : "Settle Now",
                          }),
                        ],
                      }),
                    ],
                  }),
              ],
            }),
          ],
        }),
        B &&
          jsx("div", {
            className:
              "fixed inset-0 z-60 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4",
            children: jsxs("div", {
              className:
                "bg-white rounded-xl shadow-2xl border border-gray-300 w-full max-w-xs overflow-hidden p-4 space-y-3 font-sans",
              children: [
                jsxs("div", {
                  className: "flex items-center justify-between border-b pb-2",
                  children: [
                    jsx("h4", {
                      className: "font-bold text-xs text-slate-800 truncate",
                      children: r
                        ? `تعديل كمية الصنف: ${B.nameAr}`
                        : `Edit Qty: ${B.nameEn}`,
                    }),
                    jsx("button", {
                      onClick: () => W(null),
                      className: "text-slate-400 hover:text-slate-600",
                      children: jsx(XIcon, { size: 16 }),
                    }),
                  ],
                }),
                jsxs("div", {
                  className: "space-y-2 text-xs",
                  children: [
                    jsx("label", {
                      className:
                        "block text-[11px] font-bold text-slate-600 mb-1",
                      children: r
                        ? "كمية الجرد الفعلية الجديدة"
                        : "New Actual Inventory Qty",
                    }),
                    jsx("input", {
                      type: "number",
                      min: "0",
                      step: "any",
                      autoFocus: true,
                      value: f,
                      onChange: (st) => Z(st.target.value),
                      onKeyDown: (st) => {
                        st.key === "Enter" && Ue();
                      },
                      className:
                        "w-full bg-slate-50 border border-gray-300 rounded-[5px] p-2 text-sm font-black text-center outline-none focus:border-[#FF6900]",
                    }),
                  ],
                }),
                jsxs("div", {
                  className:
                    "flex items-center justify-end gap-2 pt-2 border-t border-gray-100",
                  children: [
                    jsx("button", {
                      type: "button",
                      onClick: () => W(null),
                      className:
                        "px-3 py-1.5 text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-[5px]",
                      children: r ? "إلغاء" : "Cancel",
                    }),
                    jsx("button", {
                      type: "button",
                      onClick: Ue,
                      className:
                        "px-4 py-1.5 text-xs font-bold text-white bg-[#FF6900] hover:bg-[#e65c00] rounded-[5px]",
                      children: r ? "تطبيق" : "Apply",
                    }),
                  ],
                }),
              ],
            }),
          }),
        jsx(AnimatePresence, {
          children:
            xe &&
            jsx("div", {
              className:
                "fixed inset-0 bg-black/50 z-[300] flex items-center justify-center p-4",
              children: jsxs(motion.div, {
                initial: { opacity: 0, scale: 0.95 },
                animate: { opacity: 1, scale: 1 },
                exit: { opacity: 0, scale: 0.95 },
                className:
                  "bg-white rounded-[8px] shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh] border border-gray-100",
                children: [
                  jsxs("div", {
                    className:
                      "bg-[#FF6900] h-[46px] min-h-[46px] max-h-[46px] px-4 flex items-center justify-between text-white shadow-xs shrink-0",
                    children: [
                      jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [
                          jsx(FileText, { size: 18, className: "text-white" }),
                          jsx("h3", {
                            className: "font-bold text-sm tracking-wide",
                            children: r
                              ? "البحث فى اوامر البيع"
                              : "Search Sales Orders",
                          }),
                        ],
                      }),
                      jsx("button", {
                        onClick: () => {
                          (C(false), de(false));
                        },
                        className:
                          "p-1 hover:bg-white/20 rounded-full transition-colors cursor-pointer",
                        children: jsx(XIcon, { size: 18 }),
                      }),
                    ],
                  }),
                  jsxs("div", {
                    className:
                      "p-3 border-b border-gray-100 bg-gray-50 flex flex-col gap-2.5 shrink-0",
                    children: [
                      jsxs("div", {
                        className: "flex items-center gap-2",
                        children: [
                          jsxs("div", {
                            className: "relative flex-1",
                            children: [
                              jsx(Search, {
                                className:
                                  "absolute right-3 top-1/2 -translate-y-1/2 text-gray-400",
                                size: 16,
                              }),
                              jsx("input", {
                                type: "text",
                                placeholder: r
                                  ? "بحث برقم الاوردر او العميل او البائع..."
                                  : "Search by order#, customer, seller...",
                                value: N,
                                onChange: (st) => {
                                  (q(st.target.value), P(1));
                                },
                                className:
                                  "w-full pr-9 pl-4 h-[34px] rounded-[5px] border border-gray-200 focus:outline-none focus:border-[#FF6900] focus:ring-1 focus:ring-[#FF6900] text-xs bg-white shadow-2xs transition-all",
                              }),
                            ],
                          }),
                          jsxs("button", {
                            onClick: () => de(!Y),
                            className: `h-[34px] px-3 rounded-[5px] border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs ${Y ? "bg-orange-50 border-[#FF6900] text-[#FF6900]" : "bg-white border-gray-200 text-gray-700 hover:bg-gray-100"}`,
                            children: [
                              jsx(Filter, { size: 14 }),
                              jsx("span", {
                                children: r ? "بحث متقدم" : "Advanced Search",
                              }),
                            ],
                          }),
                        ],
                      }),
                      jsxs("div", {
                        className:
                          "flex items-center justify-between border-t border-gray-200/60 pt-2",
                        children: [
                          jsx("div", {
                            className: "flex items-center gap-2",
                            children: jsxs("button", {
                              onClick: Pt,
                              disabled: z.length === 0,
                              className:
                                "h-[32px] px-4 rounded-[5px] bg-[#FF6900] hover:bg-[#e65c00] text-white text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-2xs flex items-center gap-1.5 active:scale-95",
                              children: [
                                jsx(Download, { size: 14 }),
                                jsx("span", {
                                  children: r
                                    ? "ادراج بملف الجرد"
                                    : "Insert to Inventory",
                                }),
                              ],
                            }),
                          }),
                          jsx("div", {
                            className: "text-xs text-gray-500 font-medium",
                            children: r
                              ? `إجمالي النتائج: ${Me.length}`
                              : `Total results: ${Me.length}`,
                          }),
                        ],
                      }),
                    ],
                  }),
                  jsx("div", {
                    className: "flex-1 overflow-y-auto min-h-0 bg-white",
                    children: jsxs("table", {
                      className: "w-full text-right text-xs border-collapse",
                      children: [
                        jsxs("thead", {
                          className:
                            "bg-[#FF6900] text-white select-none sticky top-0 z-10 font-bold",
                          children: [
                            jsxs("tr", {
                              className: "h-[38px]",
                              children: [
                                jsx("th", {
                                  className: "py-2 px-3 text-center w-[40px]",
                                  children: jsx("input", {
                                    type: "checkbox",
                                    checked:
                                      Me.length > 0 && z.length === Me.length,
                                    onChange: (st) => {
                                      st.target.checked
                                        ? $(Me.map((at) => at.id))
                                        : $([]);
                                    },
                                    className:
                                      "rounded border-gray-300 text-[#FF6900] focus:ring-[#FF6900] cursor-pointer",
                                  }),
                                }),
                                jsx("th", {
                                  className: "py-2 px-3",
                                  children: r ? "رقم الاوردر" : "Order #",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3",
                                  children: r ? "تاريخ الاوردر" : "Order Date",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3",
                                  children: r ? "اسم البائع" : "Seller Name",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3",
                                  children: r
                                    ? "اجمالى الفاتورة"
                                    : "Total Amount",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3",
                                  children: r ? "الحالة" : "Status",
                                }),
                                jsx("th", {
                                  className: "py-2 px-3",
                                  children: r ? "المستخدم" : "User",
                                }),
                              ],
                            }),
                            Y &&
                              jsxs("tr", {
                                className:
                                  "bg-orange-50/90 border-b border-orange-200 animate-in fade-in slide-in-from-top-1 duration-150",
                                children: [
                                  jsx("th", {
                                    className: "p-[1.5px] text-center",
                                    children: jsx("button", {
                                      type: "button",
                                      onClick: O,
                                      className:
                                        "w-full h-[34px] flex items-center justify-center text-red-500 hover:text-red-700 transition cursor-pointer",
                                      title: r
                                        ? "مسح التصفية"
                                        : "Clear filters",
                                      children: jsx(XIcon, {
                                        size: 15,
                                        className: "stroke-[2.5]",
                                      }),
                                    }),
                                  }),
                                  jsx("th", {
                                    className: "p-[1.5px]",
                                    children: jsxs("div", {
                                      className: "relative w-full h-[34px]",
                                      children: [
                                        jsx("input", {
                                          type: "text",
                                          value: U,
                                          onChange: (st) => {
                                            (X(st.target.value), P(1));
                                          },
                                          placeholder: r
                                            ? "بحث..."
                                            : "Search...",
                                          className:
                                            "w-full h-full text-xs font-normal text-slate-800 bg-transparent border border-transparent rounded-[3px] p-[1.5px] focus:border-[#FF6900] focus:bg-white outline-none pl-6 pr-2 transition-all placeholder:text-slate-400",
                                        }),
                                        jsx(Search, {
                                          size: 12,
                                          className:
                                            "absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                        }),
                                      ],
                                    }),
                                  }),
                                  jsx("th", {
                                    className: "p-[1.5px]",
                                    children: jsxs("div", {
                                      className: "relative w-full h-[34px]",
                                      children: [
                                        jsx("input", {
                                          type: "text",
                                          value: K,
                                          onChange: (st) => {
                                            (G(st.target.value), P(1));
                                          },
                                          placeholder: r
                                            ? "بحث..."
                                            : "Search...",
                                          className:
                                            "w-full h-full text-xs font-normal text-slate-800 bg-transparent border border-transparent rounded-[3px] p-[1.5px] focus:border-[#FF6900] focus:bg-white outline-none pl-6 pr-2 transition-all placeholder:text-slate-400",
                                        }),
                                        jsx(Search, {
                                          size: 12,
                                          className:
                                            "absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                        }),
                                      ],
                                    }),
                                  }),
                                  jsx("th", {
                                    className: "p-[1.5px]",
                                    children: jsxs("div", {
                                      className: "relative w-full h-[34px]",
                                      children: [
                                        jsx("input", {
                                          type: "text",
                                          value: Pe,
                                          onChange: (st) => {
                                            (be(st.target.value), P(1));
                                          },
                                          placeholder: r
                                            ? "بحث..."
                                            : "Search...",
                                          className:
                                            "w-full h-full text-xs font-normal text-slate-800 bg-transparent border border-transparent rounded-[3px] p-[1.5px] focus:border-[#FF6900] focus:bg-white outline-none pl-6 pr-2 transition-all placeholder:text-slate-400",
                                        }),
                                        jsx(Search, {
                                          size: 12,
                                          className:
                                            "absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                        }),
                                      ],
                                    }),
                                  }),
                                  jsx("th", {
                                    className: "p-[1.5px]",
                                    children: jsxs("div", {
                                      className: "relative w-full h-[34px]",
                                      children: [
                                        jsx("input", {
                                          type: "text",
                                          value: me,
                                          onChange: (st) => {
                                            (pe(st.target.value), P(1));
                                          },
                                          placeholder: r
                                            ? "بحث..."
                                            : "Search...",
                                          className:
                                            "w-full h-full text-xs font-normal text-slate-800 bg-transparent border border-transparent rounded-[3px] p-[1.5px] focus:border-[#FF6900] focus:bg-white outline-none pl-6 pr-2 transition-all placeholder:text-slate-400",
                                        }),
                                        jsx(Search, {
                                          size: 12,
                                          className:
                                            "absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                        }),
                                      ],
                                    }),
                                  }),
                                  jsx("th", {
                                    className: "p-[1.5px]",
                                    children: jsxs("select", {
                                      value: L,
                                      onChange: (st) => {
                                        (A(st.target.value), P(1));
                                      },
                                      className:
                                        "w-full h-[34px] text-xs font-normal text-slate-800 bg-transparent border border-transparent rounded-[3px] p-[1.5px] focus:border-[#FF6900] focus:bg-white outline-none transition-all cursor-pointer",
                                      children: [
                                        jsx("option", {
                                          value: "ALL",
                                          children: r ? "الكل" : "All",
                                        }),
                                        jsx("option", {
                                          value: "تم التسليم",
                                          children: r
                                            ? "تم التسليم"
                                            : "Delivered",
                                        }),
                                        jsx("option", {
                                          value: "معلق",
                                          children: r ? "معلق" : "Pending",
                                        }),
                                      ],
                                    }),
                                  }),
                                  jsx("th", {
                                    className: "p-[1.5px]",
                                    children: jsxs("div", {
                                      className: "relative w-full h-[34px]",
                                      children: [
                                        jsx("input", {
                                          type: "text",
                                          value: Ne,
                                          onChange: (st) => {
                                            (Ae(st.target.value), P(1));
                                          },
                                          placeholder: r
                                            ? "بحث..."
                                            : "Search...",
                                          className:
                                            "w-full h-full text-xs font-normal text-slate-800 bg-transparent border border-transparent rounded-[3px] p-[1.5px] focus:border-[#FF6900] focus:bg-white outline-none pl-6 pr-2 transition-all placeholder:text-slate-400",
                                        }),
                                        jsx(Search, {
                                          size: 12,
                                          className:
                                            "absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none",
                                        }),
                                      ],
                                    }),
                                  }),
                                ],
                              }),
                          ],
                        }),
                        jsx("tbody", {
                          className: "divide-y divide-gray-100",
                          children:
                            Me.length === 0
                              ? jsx("tr", {
                                  children: jsx("td", {
                                    colSpan: 7,
                                    className: "py-8 text-center text-gray-400",
                                    children: r
                                      ? "لا توجد أوامر بيع مطابقة للبحث"
                                      : "No sales orders match your search",
                                  }),
                                })
                              : Me.slice((H - 1) * 6, H * 6).map((st) => {
                                  const at = z.includes(st.id);
                                  return jsxs(
                                    "tr",
                                    {
                                      className: `hover:bg-orange-50/30 transition-colors cursor-pointer ${at ? "bg-orange-50/50" : ""}`,
                                      onClick: () => {
                                        $(
                                          at
                                            ? z.filter((ge) => ge !== st.id)
                                            : [...z, st.id],
                                        );
                                      },
                                      children: [
                                        jsx("td", {
                                          className: "py-2.5 px-3 text-center",
                                          onClick: (ge) => ge.stopPropagation(),
                                          children: jsx("input", {
                                            type: "checkbox",
                                            checked: at,
                                            onChange: (ge) => {
                                              ge.target.checked
                                                ? $([...z, st.id])
                                                : $(
                                                    z.filter(
                                                      (ce) => ce !== st.id,
                                                    ),
                                                  );
                                            },
                                            className:
                                              "rounded border-gray-300 text-[#FF6900] focus:ring-[#FF6900] cursor-pointer",
                                          }),
                                        }),
                                        jsx("td", {
                                          className:
                                            "py-2.5 px-3 font-semibold text-gray-800",
                                          children: st.id,
                                        }),
                                        jsx("td", {
                                          className:
                                            "py-2.5 px-3 text-gray-600",
                                          children: st.date,
                                        }),
                                        jsx("td", {
                                          className:
                                            "py-2.5 px-3 text-gray-800",
                                          children: st.seller,
                                        }),
                                        jsxs("td", {
                                          className:
                                            "py-2.5 px-3 font-bold text-gray-900",
                                          children: [st.totalAmount, " ر.س"],
                                        }),
                                        jsx("td", {
                                          className: "py-2.5 px-3",
                                          children: jsx("span", {
                                            className: `px-2 py-0.5 rounded text-[11px] font-bold ${st.status === "تم التسليم" ? "text-green-700 bg-green-50" : "text-amber-700 bg-amber-50"}`,
                                            children: st.status,
                                          }),
                                        }),
                                        jsx("td", {
                                          className:
                                            "py-2.5 px-3 text-gray-600",
                                          children: st.user,
                                        }),
                                      ],
                                    },
                                    st.id,
                                  );
                                }),
                        }),
                      ],
                    }),
                  }),
                  jsxs("div", {
                    className:
                      "h-[46px] min-h-[46px] max-h-[46px] bg-slate-50 border-t border-gray-200 px-4 flex items-center justify-between shrink-0 mb-[3px]",
                    children: [
                      jsx("button", {
                        type: "button",
                        onClick: () => {
                          (C(false), de(false));
                        },
                        className:
                          "h-[32px] px-3 text-xs font-bold text-slate-600 bg-white hover:bg-slate-100 rounded-[5px] border border-gray-300 cursor-pointer shadow-2xs",
                        children: r ? "إلغاء ورجوع" : "Cancel",
                      }),
                      (() => {
                        const st = Me.length,
                          at = Math.max(1, Math.ceil(st / 6));
                        return jsxs("div", {
                          className: "flex items-center justify-center gap-2",
                          children: [
                            jsx("button", {
                              disabled: H === 1,
                              onClick: () => P((ge) => Math.max(1, ge - 1)),
                              className:
                                "h-[32px] px-2.5 rounded-[5px] border border-gray-300 bg-white text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center shadow-2xs",
                              children: r
                                ? jsx(ArrowRight, { size: 15 })
                                : jsx(ArrowLeft, { size: 15 }),
                            }),
                            jsx("div", {
                              className: "flex items-center gap-1",
                              children: [...Array(at)].map((ge, ce) =>
                                jsx(
                                  "button",
                                  {
                                    onClick: () => P(ce + 1),
                                    className: `h-[32px] min-w-[32px] px-2 rounded-[5px] text-xs font-bold border transition-colors cursor-pointer shadow-2xs ${H === ce + 1 ? "bg-[#FF6900] text-white border-[#FF6900]" : "bg-white text-gray-600 border-gray-300 hover:bg-gray-100"}`,
                                    children: ce + 1,
                                  },
                                  ce,
                                ),
                              ),
                            }),
                            jsx("button", {
                              disabled: H === at,
                              onClick: () => P((ge) => Math.min(at, ge + 1)),
                              className:
                                "h-[32px] px-2.5 rounded-[5px] border border-gray-300 bg-white text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center shadow-2xs",
                              children: r
                                ? jsx(ArrowLeft, { size: 15 })
                                : jsx(ArrowRight, { size: 15 }),
                            }),
                          ],
                        });
                      })(),
                    ],
                  }),
                ],
              }),
            }),
        }),
      ],
    }),
  });
}
