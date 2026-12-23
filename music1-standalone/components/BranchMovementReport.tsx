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
import { loadBranchMovement, onProductCanvasAuth } from "@/lib/api/productReports";

export default function BranchMovementReport({
  lang: t,
  params: a,
  onBackToParams: n,
}) {
  const o = t === "ar",
    [l, r] = React.useState("table"),
    [i, p] = React.useState(""),
    [x, j] = React.useState(1),
    [u, y] = React.useState(10),
    [g, w] = React.useState(false),
    [k, M] = React.useState(false),
    [F, c] = React.useState(null),
    [T, se] = React.useState({
      docNo: "",
      docType: "all",
      date: "",
      oppositeParty: "",
      direction: "all",
      itemsCount: "",
      amount: "",
      userName: "",
    }),
    [B, W] = React.useState(null),
    [f, Z] = React.useState({
      docNo: true,
      date: true,
      docType: true,
      oppositeParty: true,
      direction: true,
      itemsCount: true,
      amount: true,
      userName: true,
      notes: true,
    }),
    [D, setBranchRows] = React.useState([]);
  React.useEffect(() => {
    const stop = onProductCanvasAuth(() => {
      void loadBranchMovement({
        branchNameAr: a?.branchNameAr || a?.branchName,
        fromDate: a?.fromDate,
        toDate: a?.toDate,
      })
        .then((rows) => setBranchRows(rows))
        .catch((e) => console.error(e));
    });
    return stop;
  }, [a]);
  const fe = React.useMemo(
      () =>
        D.filter((I) => {
          if (
            a.movementType &&
            a.movementType !== "all" &&
            I.docType !== a.movementType
          )
            return false;
          if (i.trim()) {
            const re = i.toLowerCase().trim();
            if (!(
              I.docNo.toLowerCase().includes(re) ||
              I.docTypeAr.toLowerCase().includes(re) ||
              I.oppositeParty.toLowerCase().includes(re) ||
              I.userName.toLowerCase().includes(re) ||
              I.notes.toLowerCase().includes(re)
            ))
              return false;
          }
          return !(
            k &&
            ((T.docNo &&
              !I.docNo.toLowerCase().includes(T.docNo.toLowerCase())) ||
              (T.docType !== "all" && I.docType !== T.docType) ||
              (T.date && !I.date.includes(T.date)) ||
              (T.oppositeParty &&
                !I.oppositeParty
                  .toLowerCase()
                  .includes(T.oppositeParty.toLowerCase())) ||
              (T.direction !== "all" && I.direction !== T.direction) ||
              (T.itemsCount && I.itemsCount < Number(T.itemsCount)) ||
              (T.amount && I.amount < Number(T.amount)) ||
              (T.userName &&
                !I.userName.toLowerCase().includes(T.userName.toLowerCase())))
          );
        }),
      [D, a.movementType, i, k, T],
    ),
    V = Math.ceil(fe.length / u) || 1,
    te = React.useMemo(() => {
      const I = (x - 1) * u;
      return fe.slice(I, I + u);
    }, [fe, x, u]),
    ae = () => {
      (se({
        docNo: "",
        docType: "all",
        date: "",
        oppositeParty: "",
        direction: "all",
        itemsCount: "",
        amount: "",
        userName: "",
      }),
        p(""),
        j(1));
    },
    _ = React.useMemo(
      () =>
        D.filter((I) => I.docType === "sales").reduce(
          (I, re) => I + re.amount,
          0,
        ),
      [D],
    ),
    oe = React.useMemo(
      () =>
        D.filter((I) => I.docType === "sales_return").reduce(
          (I, re) => I + re.amount,
          0,
        ),
      [D],
    ),
    ne = _ - oe,
    le = React.useMemo(
      () =>
        D.filter((I) => I.docType === "purchase").reduce(
          (I, re) => I + re.amount,
          0,
        ),
      [D],
    ),
    b = React.useMemo(
      () =>
        D.filter((I) => I.docType === "purchase_return").reduce(
          (I, re) => I + re.amount,
          0,
        ),
      [D],
    ),
    he = le - b,
    v = React.useMemo(() => {
      const I = D.filter((de) => de.docType === "sales").reduce(
          (de, z) => de + z.amount,
          0,
        ),
        re = D.filter((de) => de.docType === "item_destruction").reduce(
          (de, z) => de + z.amount,
          0,
        ),
        xe = D.filter((de) => de.docType === "transfer_out").reduce(
          (de, z) => de + z.amount,
          0,
        ),
        C = D.filter((de) => de.docType === "item_issue").reduce(
          (de, z) => de + z.amount,
          0,
        ),
        N = D.filter((de) => de.docType === "purchase_return").reduce(
          (de, z) => de + z.amount,
          0,
        ),
        q = 0,
        Y = I + re + xe + C + N + q;
      return {
        sale: I,
        destruction: re,
        transferOut: xe,
        issue: C,
        purchReturn: N,
        other: q,
        total: Y,
      };
    }, [D]),
    S = React.useMemo(() => {
      const I = D.filter((q) => q.docType === "purchase").reduce(
          (q, Y) => q + Y.amount,
          0,
        ),
        re = D.filter((q) => q.docType === "transfer_in").reduce(
          (q, Y) => q + Y.amount,
          0,
        ),
        xe = D.filter(
          (q) => q.docType === "settlement" || q.docType === "item_addition",
        ).reduce((q, Y) => q + Y.amount, 0),
        C = D.filter((q) => q.docType === "sales_return").reduce(
          (q, Y) => q + Y.amount,
          0,
        ),
        N = I + re + xe + C;
      return {
        purchases: I,
        transferIn: re,
        settlement: xe,
        salesReturn: C,
        total: N,
      };
    }, [D]),
    E = (I) => {
      switch (I) {
        case "in":
          return {
            label: o ? "وارد (+)" : "In (+)",
            color: "text-emerald-700 bg-emerald-50 border-emerald-200",
          };
        case "out":
          return {
            label: o ? "صادر (-)" : "Out (-)",
            color: "text-rose-700 bg-rose-50 border-rose-200",
          };
        default:
          return {
            label: o ? "تسوية/قيد" : "Neutral",
            color: "text-blue-700 bg-blue-50 border-blue-200",
          };
      }
    };
  return jsxs("div", {
    className: cn(
      "space-y-4 font-sans select-none",
      o ? "rtl text-right" : "ltr text-left",
    ),
    children: [
      jsxs("div", {
        className:
          "bg-white border border-gray-300 rounded-xl p-3.5 sm:p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3",
        children: [
          jsxs("div", {
            className: "space-y-1",
            children: [
              jsxs("div", {
                className: "flex items-center gap-2 flex-wrap",
                children: [
                  jsx("div", {
                    className:
                      "w-8 h-8 rounded-lg bg-orange-500/10 text-[#FF6900] flex items-center justify-center shrink-0",
                    children: jsx(Activity, { size: 18, strokeWidth: 2.5 }),
                  }),
                  jsx("h2", {
                    className: "text-base sm:text-lg font-black text-slate-800",
                    children: o
                      ? "تقرير حركة الفرع الشامل"
                      : "Comprehensive Branch Movement Report",
                  }),
                  jsx("span", {
                    className:
                      "text-[11px] font-bold text-[#FF6900] bg-orange-50 border border-orange-200 px-2 py-0.5 rounded-md",
                    children:
                      a.branchNameAr ||
                      (o ? "الفرع الرئيسي - القاهرة" : "Main Branch"),
                  }),
                ],
              }),
              jsxs("div", {
                className:
                  "flex items-center gap-2 text-[11px] text-slate-500 font-medium flex-wrap",
                children: [
                  jsxs("span", {
                    className:
                      "flex items-center gap-1 font-bold text-slate-700",
                    children: [
                      jsx(Calendar, { size: 12, className: "text-orange-500" }),
                      jsx("span", {
                        children: o
                          ? `من: ${a.fromDate || "البداية"}`
                          : `From: ${a.fromDate || "Start"}`,
                      }),
                      jsx("span", { children: "-" }),
                      jsx("span", {
                        children: o
                          ? `إلى: ${a.toDate || "اليوم"}`
                          : `To: ${a.toDate || "Today"}`,
                      }),
                    ],
                  }),
                  jsx("span", { children: "•" }),
                  jsxs("span", {
                    children: [
                      o ? "الحركة المحددة: " : "Movement: ",
                      jsx("strong", {
                        className: "text-slate-800 font-bold",
                        children:
                          a.movementTypeNameAr ||
                          (o ? "كل الحركات" : "All Movements"),
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          jsx("div", {
            className: "flex items-center gap-2 shrink-0",
            children:
              n &&
              jsxs("button", {
                onClick: n,
                className:
                  "px-3 py-1.5 bg-slate-50 hover:bg-orange-50 text-slate-700 hover:text-[#FF6900] border border-gray-300 hover:border-orange-300 rounded-lg text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-2xs",
                children: [
                  jsx(Filter, { size: 13, className: "text-[#FF6900]" }),
                  jsx("span", {
                    children: o ? "تغيير المعاملات" : "Change Parameters",
                  }),
                ],
              }),
          }),
        ],
      }),
      jsxs("div", {
        className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3",
        children: [
          jsxs("div", {
            className:
              "bg-white border border-gray-300 rounded-xl p-3.5 shadow-2xs hover:border-emerald-300 transition flex flex-col justify-between",
            children: [
              jsxs("div", {
                className: "flex items-start justify-between",
                children: [
                  jsxs("div", {
                    children: [
                      jsx("span", {
                        className: "text-[11px] font-bold text-slate-500 block",
                        children: o ? "صافي المبيعات" : "Net Sales",
                      }),
                      jsxs("h3", {
                        className:
                          "text-lg font-black text-emerald-600 font-mono mt-0.5",
                        children: [
                          ne.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 ml-1 rtl:mr-1",
                            children: o ? "ج.م" : "EGP",
                          }),
                        ],
                      }),
                    ],
                  }),
                  jsx("div", {
                    className:
                      "w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0",
                    children: jsx(Percent, { size: 16, strokeWidth: 2.5 }),
                  }),
                ],
              }),
              jsxs("div", {
                className:
                  "mt-3 pt-2 border-t border-gray-100 flex items-center justify-between text-[10px] text-slate-500",
                children: [
                  jsxs("span", {
                    title: o ? "إجمالي المبيعات" : "Gross Sales",
                    children: [
                      o ? "مبيع: " : "Sale: ",
                      jsx("strong", {
                        className: "text-slate-700 font-mono font-bold",
                        children: _.toLocaleString(),
                      }),
                    ],
                  }),
                  jsx("span", { children: "-" }),
                  jsxs("span", {
                    title: o ? "إجمالي المرتد" : "Returns",
                    children: [
                      o ? "مرتد: " : "Ret: ",
                      jsx("strong", {
                        className: "text-rose-600 font-mono font-bold",
                        children: oe.toLocaleString(),
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          jsxs("div", {
            className:
              "bg-white border border-gray-300 rounded-xl p-3.5 shadow-2xs hover:border-blue-300 transition flex flex-col justify-between",
            children: [
              jsxs("div", {
                className: "flex items-start justify-between",
                children: [
                  jsxs("div", {
                    children: [
                      jsx("span", {
                        className: "text-[11px] font-bold text-slate-500 block",
                        children: o ? "صافي المشتريات" : "Net Purchases",
                      }),
                      jsxs("h3", {
                        className:
                          "text-lg font-black text-blue-600 font-mono mt-0.5",
                        children: [
                          he.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 ml-1 rtl:mr-1",
                            children: o ? "ج.م" : "EGP",
                          }),
                        ],
                      }),
                    ],
                  }),
                  jsx("div", {
                    className:
                      "w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center shrink-0",
                    children: jsx(FileText, { size: 16, strokeWidth: 2.5 }),
                  }),
                ],
              }),
              jsxs("div", {
                className:
                  "mt-3 pt-2 border-t border-gray-100 flex items-center justify-between text-[10px] text-slate-500",
                children: [
                  jsxs("span", {
                    title: o ? "إجمالي المشتريات" : "Gross Purchases",
                    children: [
                      o ? "مشتريات: " : "Purch: ",
                      jsx("strong", {
                        className: "text-slate-700 font-mono font-bold",
                        children: le.toLocaleString(),
                      }),
                    ],
                  }),
                  jsx("span", { children: "-" }),
                  jsxs("span", {
                    title: o ? "مرتد مشتريات" : "Purch Returns",
                    children: [
                      o ? "مرتد: " : "Ret: ",
                      jsx("strong", {
                        className: "text-amber-600 font-mono font-bold",
                        children: b.toLocaleString(),
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          jsxs("div", {
            className:
              "bg-white border border-gray-300 rounded-xl p-3.5 shadow-2xs hover:border-rose-300 transition flex flex-col justify-between",
            children: [
              jsxs("div", {
                className: "flex items-start justify-between",
                children: [
                  jsxs("div", {
                    children: [
                      jsx("span", {
                        className: "text-[11px] font-bold text-slate-500 block",
                        children: o
                          ? "إجمالي الصادر من الفرع"
                          : "Total Outflow",
                      }),
                      jsxs("h3", {
                        className:
                          "text-lg font-black text-rose-600 font-mono mt-0.5",
                        children: [
                          v.total.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 ml-1 rtl:mr-1",
                            children: o ? "ج.م" : "EGP",
                          }),
                        ],
                      }),
                    ],
                  }),
                  jsx("div", {
                    className:
                      "w-8 h-8 rounded-lg bg-rose-100 text-rose-600 flex items-center justify-center shrink-0",
                    children: jsx(RotateCcw, { size: 16, strokeWidth: 2.5 }),
                  }),
                ],
              }),
              jsxs("div", {
                className:
                  "mt-3 pt-2 border-t border-gray-100 grid grid-cols-3 gap-1 text-[9px] text-slate-500 leading-tight",
                children: [
                  jsxs("span", {
                    className: "truncate",
                    title: o ? "مبيع" : "Sales",
                    children: [
                      o ? "مبيع: " : "Sale: ",
                      jsx("strong", {
                        className: "text-slate-700 font-mono",
                        children: v.sale.toLocaleString(),
                      }),
                    ],
                  }),
                  jsxs("span", {
                    className: "truncate",
                    title: o ? "تحويل" : "Transfer",
                    children: [
                      o ? "تحويل: " : "Trf: ",
                      jsx("strong", {
                        className: "text-purple-600 font-mono",
                        children: v.transferOut.toLocaleString(),
                      }),
                    ],
                  }),
                  jsxs("span", {
                    className: "truncate",
                    title: o ? "صرف" : "Issue",
                    children: [
                      o ? "صرف: " : "Iss: ",
                      jsx("strong", {
                        className: "text-slate-700 font-mono",
                        children: v.issue.toLocaleString(),
                      }),
                    ],
                  }),
                  jsxs("span", {
                    className: "truncate",
                    title: o ? "هالك" : "Destruction",
                    children: [
                      o ? "هالك: " : "Dam: ",
                      jsx("strong", {
                        className: "text-red-600 font-mono",
                        children: v.destruction.toLocaleString(),
                      }),
                    ],
                  }),
                  jsxs("span", {
                    className: "truncate",
                    title: o ? "مرتد مشتريات" : "Purch Ret",
                    children: [
                      o ? "مرتد: " : "Ret: ",
                      jsx("strong", {
                        className: "text-amber-600 font-mono",
                        children: v.purchReturn.toLocaleString(),
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
          jsxs("div", {
            className:
              "bg-white border border-gray-300 rounded-xl p-3.5 shadow-2xs hover:border-teal-300 transition flex flex-col justify-between",
            children: [
              jsxs("div", {
                className: "flex items-start justify-between",
                children: [
                  jsxs("div", {
                    children: [
                      jsx("span", {
                        className: "text-[11px] font-bold text-slate-500 block",
                        children: o
                          ? "إجمالي الوارد إلى الفرع"
                          : "Total Inflow",
                      }),
                      jsxs("h3", {
                        className:
                          "text-lg font-black text-teal-600 font-mono mt-0.5",
                        children: [
                          S.total.toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] font-bold text-slate-400 ml-1 rtl:mr-1",
                            children: o ? "ج.م" : "EGP",
                          }),
                        ],
                      }),
                    ],
                  }),
                  jsx("div", {
                    className:
                      "w-8 h-8 rounded-lg bg-teal-100 text-teal-600 flex items-center justify-center shrink-0",
                    children: jsx(ShoppingBag, { size: 16, strokeWidth: 2.5 }),
                  }),
                ],
              }),
              jsxs("div", {
                className:
                  "mt-3 pt-2 border-t border-gray-100 grid grid-cols-2 gap-1 text-[9px] text-slate-500 leading-tight",
                children: [
                  jsxs("span", {
                    className: "truncate",
                    title: o ? "مشتريات" : "Purchases",
                    children: [
                      o ? "مشتريات: " : "Purch: ",
                      jsx("strong", {
                        className: "text-slate-700 font-mono",
                        children: S.purchases.toLocaleString(),
                      }),
                    ],
                  }),
                  jsxs("span", {
                    className: "truncate",
                    title: o ? "تحويل وارد" : "Transfer In",
                    children: [
                      o ? "تحويل: " : "Trf: ",
                      jsx("strong", {
                        className: "text-purple-600 font-mono",
                        children: S.transferIn.toLocaleString(),
                      }),
                    ],
                  }),
                  jsxs("span", {
                    className: "truncate",
                    title: o ? "تسويات/إضافة" : "Settlement/Add",
                    children: [
                      o ? "تسويات: " : "Set: ",
                      jsx("strong", {
                        className: "text-teal-600 font-mono",
                        children: S.settlement.toLocaleString(),
                      }),
                    ],
                  }),
                  jsxs("span", {
                    className: "truncate",
                    title: o ? "مرتد مبيع" : "Sales Ret",
                    children: [
                      o ? "مرتد: " : "Ret: ",
                      jsx("strong", {
                        className: "text-rose-600 font-mono",
                        children: S.salesReturn.toLocaleString(),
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
          "bg-white border border-gray-300 rounded-xl p-2.5 shadow-2xs flex items-center gap-2",
        children: [
          jsx("div", {
            className: "shrink-0",
            children: jsx(ExportDataButton, {
              data: fe,
              columns: [
                { header: o ? "رقم المستند" : "Doc No.", key: "docNo" },
                { header: o ? "نوع الحركة" : "Doc Type", key: "docTypeAr" },
                { header: o ? "التاريخ" : "Date", key: "date" },
                {
                  header: o ? "الجهة المقابلة" : "Opposite Party",
                  key: "oppositeParty",
                },
                { header: o ? "الاتجاه" : "Direction", key: "direction" },
                { header: o ? "عدد البنود" : "Items Count", key: "itemsCount" },
                { header: o ? "القيمة" : "Amount", key: "amount" },
                { header: o ? "المستخدم" : "User", key: "userName" },
                { header: o ? "ملاحظات" : "Notes", key: "notes" },
              ],
              fileName: `Branch_Movement_${a.branchId || "main"}`,
              lang: t,
            }),
          }),
          jsxs("div", {
            className: "flex-1 min-w-0 relative",
            children: [
              jsx(Search, {
                size: 14,
                className:
                  "absolute right-3 rtl:right-3 ltr:left-3 top-1/2 -translate-y-1/2 text-slate-400",
              }),
              jsx("input", {
                type: "text",
                value: i,
                onChange: (I) => p(I.target.value),
                placeholder: o
                  ? "بحث في أرقام المستندات، الجهة، البيان، والمستخدم..."
                  : "Search docs, party, user...",
                className:
                  "w-full h-[36px] bg-slate-50 hover:bg-white focus:bg-white border border-gray-300 rounded-lg text-xs font-bold text-slate-800 pr-9 rtl:pr-9 ltr:pl-9 pl-3 outline-none focus:border-[#FF6900] transition",
              }),
              i &&
                jsx("button", {
                  onClick: () => p(""),
                  className:
                    "absolute left-2.5 rtl:left-2.5 ltr:right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600",
                  children: jsx(XIcon, { size: 14 }),
                }),
            ],
          }),
          jsxs("button", {
            onClick: () => M(!k),
            className: cn(
              "h-[36px] px-3 rounded-lg border text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shrink-0",
              k
                ? "bg-orange-50 border-orange-300 text-[#FF6900]"
                : "bg-slate-50 hover:bg-slate-100 border-gray-300 text-slate-700",
            ),
            title: o ? "البحث المتقدم برؤوس الأعمدة" : "Advanced Column Filter",
            children: [
              jsx(Filter, {
                size: 14,
                className: k ? "text-[#FF6900]" : "text-slate-500",
              }),
              jsx("span", {
                className: "hidden sm:inline",
                children: o ? "بحث متقدم" : "Filter",
              }),
            ],
          }),
          jsxs("div", {
            className:
              "hidden sm:flex items-center border border-gray-300 rounded-lg overflow-hidden shrink-0",
            children: [
              jsx("button", {
                onClick: () => r("table"),
                className: cn(
                  "px-2.5 h-[36px] text-xs font-bold transition flex items-center justify-center cursor-pointer",
                  l === "table"
                    ? "bg-orange-500 text-white"
                    : "bg-white text-slate-600 hover:bg-slate-50",
                ),
                title: o ? "عرض جدول" : "Table View",
                children: o ? "جدول" : "Table",
              }),
              jsx("button", {
                onClick: () => r("cards"),
                className: cn(
                  "px-2.5 h-[36px] text-xs font-bold transition flex items-center justify-center cursor-pointer",
                  l === "cards"
                    ? "bg-orange-500 text-white"
                    : "bg-white text-slate-600 hover:bg-slate-50",
                ),
                title: o ? "عرض كروت" : "Cards View",
                children: o ? "كروت" : "Cards",
              }),
            ],
          }),
          jsx("button", {
            onClick: () => w(true),
            className:
              "w-[36px] h-[36px] rounded-lg border border-gray-300 bg-slate-50 hover:bg-slate-100 text-slate-600 flex items-center justify-center transition cursor-pointer shrink-0",
            title: o ? "تخصيص الأعمدة" : "Customize Columns",
            children: jsx(Settings, { size: 15 }),
          }),
        ],
      }),
      jsxs("div", {
        className:
          "bg-white border border-gray-300 rounded-xl overflow-hidden shadow-xs",
        children: [
          jsx("div", {
            className: cn(
              "overflow-x-auto",
              l === "cards" ? "hidden" : "block sm:block",
            ),
            children: jsxs("table", {
              className:
                "w-full text-xs text-right rtl:text-right ltr:text-left border-collapse",
              children: [
                jsxs("thead", {
                  children: [
                    jsxs("tr", {
                      className:
                        "bg-slate-100/80 border-b border-gray-300 text-slate-700 font-black h-[40px]",
                      children: [
                        jsx("th", {
                          className:
                            "w-[45px] px-2 text-center border-l rtl:border-l ltr:border-r border-gray-200",
                          children: k
                            ? jsx("button", {
                                onClick: ae,
                                title: o
                                  ? "إعادة ضبط ومسح الفلاتر"
                                  : "Reset filters",
                                className:
                                  "text-red-500 hover:text-red-700 flex items-center justify-center mx-auto",
                                children: jsx(XIcon, {
                                  size: 15,
                                  strokeWidth: 2.5,
                                }),
                              })
                            : null,
                        }),
                        f.docNo &&
                          jsx("th", {
                            className:
                              "px-3 py-2 border-l rtl:border-l ltr:border-r border-gray-200",
                            children: o ? "رقم المستند" : "Doc No.",
                          }),
                        f.docType &&
                          jsx("th", {
                            className:
                              "px-3 py-2 border-l rtl:border-l ltr:border-r border-gray-200",
                            children: o ? "نوع الحركة" : "Movement Type",
                          }),
                        f.date &&
                          jsx("th", {
                            className:
                              "px-3 py-2 border-l rtl:border-l ltr:border-r border-gray-200",
                            children: o ? "التاريخ والوقت" : "Date & Time",
                          }),
                        f.oppositeParty &&
                          jsx("th", {
                            className:
                              "px-3 py-2 border-l rtl:border-l ltr:border-r border-gray-200",
                            children: o
                              ? "الجهة المقابلة / الحساب"
                              : "Opposite Party",
                          }),
                        f.direction &&
                          jsx("th", {
                            className:
                              "px-3 py-2 border-l rtl:border-l ltr:border-r border-gray-200 text-center",
                            children: o ? "الاتجاه" : "Direction",
                          }),
                        f.itemsCount &&
                          jsx("th", {
                            className:
                              "px-3 py-2 border-l rtl:border-l ltr:border-r border-gray-200 text-center",
                            children: o ? "الأصناف" : "Items",
                          }),
                        f.amount &&
                          jsx("th", {
                            className:
                              "px-3 py-2 border-l rtl:border-l ltr:border-r border-gray-200 text-left rtl:text-left ltr:text-right font-mono",
                            children: o ? "القيمة (ج.م)" : "Amount (EGP)",
                          }),
                        f.userName &&
                          jsx("th", {
                            className:
                              "px-3 py-2 border-l rtl:border-l ltr:border-r border-gray-200",
                            children: o ? "المستخدم" : "User",
                          }),
                        f.notes &&
                          jsx("th", {
                            className: "px-3 py-2",
                            children: o ? "البيان / ملاحظات" : "Notes",
                          }),
                      ],
                    }),
                    k &&
                      jsxs("tr", {
                        className:
                          "bg-orange-50/40 border-b border-orange-200 animate-in fade-in slide-in-from-top-1 duration-150",
                        children: [
                          jsx("td", {
                            className:
                              "px-1 text-center border-l rtl:border-l ltr:border-r border-gray-200",
                            children: jsx("button", {
                              onClick: ae,
                              className:
                                "text-red-500 hover:text-red-700 p-1 flex items-center justify-center mx-auto",
                              title: o ? "مسح فلاتر البحث" : "Clear filters",
                              children: jsx(XIcon, {
                                size: 14,
                                strokeWidth: 2.5,
                              }),
                            }),
                          }),
                          f.docNo &&
                            jsx("td", {
                              className:
                                "p-[1.5px] border-l rtl:border-l ltr:border-r border-gray-200",
                              children: jsxs("div", {
                                className: "relative flex items-center",
                                children: [
                                  jsx("input", {
                                    type: "text",
                                    value: T.docNo,
                                    onChange: (I) =>
                                      se((re) => ({
                                        ...re,
                                        docNo: I.target.value,
                                      })),
                                    placeholder: o ? "بحث..." : "Search...",
                                    className:
                                      "w-full h-[34px] px-2 bg-transparent border border-transparent rounded-[3px] text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white transition",
                                  }),
                                  jsx(Search, {
                                    size: 12,
                                    className:
                                      "absolute left-1.5 rtl:left-1.5 ltr:right-1.5 text-slate-400 pointer-events-none",
                                  }),
                                ],
                              }),
                            }),
                          f.docType &&
                            jsx("td", {
                              className:
                                "p-[1.5px] border-l rtl:border-l ltr:border-r border-gray-200",
                              children: jsxs("select", {
                                value: T.docType,
                                onChange: (I) =>
                                  se((re) => ({
                                    ...re,
                                    docType: I.target.value,
                                  })),
                                className:
                                  "w-full h-[34px] px-1 bg-transparent border border-transparent rounded-[3px] text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white transition cursor-pointer",
                                children: [
                                  jsx("option", {
                                    value: "all",
                                    children: o ? "الكل..." : "All...",
                                  }),
                                  jsx("option", {
                                    value: "sales",
                                    children: o ? "مبيعات" : "Sales",
                                  }),
                                  jsx("option", {
                                    value: "sales_return",
                                    children: o
                                      ? "مرتجع مبيعات"
                                      : "Sales Return",
                                  }),
                                  jsx("option", {
                                    value: "purchase",
                                    children: o ? "مشتريات" : "Purchase",
                                  }),
                                  jsx("option", {
                                    value: "purchase_return",
                                    children: o
                                      ? "مرتد مشتريات"
                                      : "Purchase Return",
                                  }),
                                  jsx("option", {
                                    value: "transfer_in",
                                    children: o ? "تحويل وارد" : "Transfer In",
                                  }),
                                  jsx("option", {
                                    value: "transfer_out",
                                    children: o ? "تحويل صادر" : "Transfer Out",
                                  }),
                                  jsx("option", {
                                    value: "item_addition",
                                    children: o ? "إضافة مخزنية" : "Addition",
                                  }),
                                  jsx("option", {
                                    value: "item_issue",
                                    children: o ? "صرف مخزني" : "Issue",
                                  }),
                                  jsx("option", {
                                    value: "item_destruction",
                                    children: o ? "إهلاك" : "Destruction",
                                  }),
                                  jsx("option", {
                                    value: "settlement",
                                    children: o ? "تسويات" : "Settlement",
                                  }),
                                  jsx("option", {
                                    value: "accounting_entry",
                                    children: o ? "قيد محاسبي" : "Journal",
                                  }),
                                ],
                              }),
                            }),
                          f.date &&
                            jsx("td", {
                              className:
                                "p-[1.5px] border-l rtl:border-l ltr:border-r border-gray-200",
                              children: jsx("input", {
                                type: "text",
                                value: T.date,
                                onChange: (I) =>
                                  se((re) => ({ ...re, date: I.target.value })),
                                placeholder: o ? "بحث..." : "Search...",
                                className:
                                  "w-full h-[34px] px-2 bg-transparent border border-transparent rounded-[3px] text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white transition",
                              }),
                            }),
                          f.oppositeParty &&
                            jsx("td", {
                              className:
                                "p-[1.5px] border-l rtl:border-l ltr:border-r border-gray-200",
                              children: jsx("input", {
                                type: "text",
                                value: T.oppositeParty,
                                onChange: (I) =>
                                  se((re) => ({
                                    ...re,
                                    oppositeParty: I.target.value,
                                  })),
                                placeholder: o ? "بحث..." : "Search...",
                                className:
                                  "w-full h-[34px] px-2 bg-transparent border border-transparent rounded-[3px] text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white transition",
                              }),
                            }),
                          f.direction &&
                            jsx("td", {
                              className:
                                "p-[1.5px] border-l rtl:border-l ltr:border-r border-gray-200",
                              children: jsxs("select", {
                                value: T.direction,
                                onChange: (I) =>
                                  se((re) => ({
                                    ...re,
                                    direction: I.target.value,
                                  })),
                                className:
                                  "w-full h-[34px] px-1 bg-transparent border border-transparent rounded-[3px] text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white transition cursor-pointer",
                                children: [
                                  jsx("option", {
                                    value: "all",
                                    children: o ? "الكل" : "All",
                                  }),
                                  jsx("option", {
                                    value: "in",
                                    children: o ? "وارد (+)" : "In (+)",
                                  }),
                                  jsx("option", {
                                    value: "out",
                                    children: o ? "صادر (-)" : "Out (-)",
                                  }),
                                  jsx("option", {
                                    value: "neutral",
                                    children: o ? "تسوية/قيد" : "Neutral",
                                  }),
                                ],
                              }),
                            }),
                          f.itemsCount &&
                            jsx("td", {
                              className:
                                "p-[1.5px] border-l rtl:border-l ltr:border-r border-gray-200",
                              children: jsx("input", {
                                type: "number",
                                value: T.itemsCount,
                                onChange: (I) =>
                                  se((re) => ({
                                    ...re,
                                    itemsCount: I.target.value,
                                  })),
                                placeholder: o ? "بحث..." : "Search...",
                                className:
                                  "w-full h-[34px] px-2 bg-transparent border border-transparent rounded-[3px] text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white transition text-center",
                              }),
                            }),
                          f.amount &&
                            jsx("td", {
                              className:
                                "p-[1.5px] border-l rtl:border-l ltr:border-r border-gray-200",
                              children: jsx("input", {
                                type: "number",
                                value: T.amount,
                                onChange: (I) =>
                                  se((re) => ({
                                    ...re,
                                    amount: I.target.value,
                                  })),
                                placeholder: o ? "بحث..." : "Search...",
                                className:
                                  "w-full h-[34px] px-2 bg-transparent border border-transparent rounded-[3px] text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white transition font-mono",
                              }),
                            }),
                          f.userName &&
                            jsx("td", {
                              className:
                                "p-[1.5px] border-l rtl:border-l ltr:border-r border-gray-200",
                              children: jsx("input", {
                                type: "text",
                                value: T.userName,
                                onChange: (I) =>
                                  se((re) => ({
                                    ...re,
                                    userName: I.target.value,
                                  })),
                                placeholder: o ? "بحث..." : "Search...",
                                className:
                                  "w-full h-[34px] px-2 bg-transparent border border-transparent rounded-[3px] text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white transition",
                              }),
                            }),
                          f.notes &&
                            jsx("td", {
                              className: "p-[1.5px]",
                              children: jsx("span", {
                                className:
                                  "text-[10px] text-slate-400 block text-center",
                                children: "-",
                              }),
                            }),
                        ],
                      }),
                  ],
                }),
                jsx("tbody", {
                  className: "divide-y divide-gray-200",
                  children:
                    te.length > 0
                      ? te.map((I) => {
                          const re = E(I.direction);
                          return jsxs(
                            "tr",
                            {
                              className:
                                "h-[40px] hover:bg-slate-50 transition-colors",
                              children: [
                                jsxs("td", {
                                  className:
                                    "w-[45px] px-1 text-center border-l rtl:border-l ltr:border-r border-gray-200 relative",
                                  children: [
                                    jsx("button", {
                                      onClick: () =>
                                        c(F === I.id ? null : I.id),
                                      className:
                                        "w-[28px] h-[28px] rounded-[4px] hover:bg-slate-200 text-slate-600 flex items-center justify-center mx-auto transition cursor-pointer",
                                      children: jsx(EllipsisVertical, {
                                        size: 14,
                                      }),
                                    }),
                                    F === I.id &&
                                      jsx("div", {
                                        className:
                                          "absolute top-8 right-2 rtl:right-2 ltr:left-2 z-50 bg-white border border-gray-200 rounded-lg shadow-lg py-1 w-44 text-right rtl:text-right ltr:text-left",
                                        children: jsxs("button", {
                                          onClick: () => {
                                            (W(I), c(null));
                                          },
                                          className:
                                            "w-full px-3 py-2 text-xs font-bold text-slate-700 hover:bg-orange-50 hover:text-[#FF6900] flex items-center gap-2 transition",
                                          children: [
                                            jsx(Eye, { size: 14 }),
                                            jsx("span", {
                                              children: o
                                                ? "معاينة المستند"
                                                : "View Document",
                                            }),
                                          ],
                                        }),
                                      }),
                                  ],
                                }),
                                f.docNo &&
                                  jsx("td", {
                                    className:
                                      "px-3 border-l rtl:border-l ltr:border-r border-gray-200 font-mono font-black",
                                    children: jsxs("button", {
                                      onClick: () => W(I),
                                      className:
                                        "text-[#FF6900] hover:text-[#e05d00] hover:underline flex items-center gap-1 cursor-pointer transition",
                                      title: o
                                        ? "اضغط لفتح ومعاينة المستند"
                                        : "Click to view document",
                                      children: [
                                        jsx("span", { children: I.docNo }),
                                        jsx(ExternalLink, {
                                          size: 11,
                                          className: "opacity-70",
                                        }),
                                      ],
                                    }),
                                  }),
                                f.docType &&
                                  jsx("td", {
                                    className:
                                      "px-3 border-l rtl:border-l ltr:border-r border-gray-200 font-bold text-slate-800",
                                    children: o ? I.docTypeAr : I.docTypeEn,
                                  }),
                                f.date &&
                                  jsxs("td", {
                                    className:
                                      "px-3 border-l rtl:border-l ltr:border-r border-gray-200 text-slate-600 font-mono",
                                    children: [
                                      jsx("span", { children: I.date }),
                                      jsx("span", {
                                        className:
                                          "text-[10px] text-slate-400 ml-1 rtl:mr-1",
                                        children: I.time,
                                      }),
                                    ],
                                  }),
                                f.oppositeParty &&
                                  jsx("td", {
                                    className:
                                      "px-3 border-l rtl:border-l ltr:border-r border-gray-200 text-slate-700 font-medium truncate max-w-[180px]",
                                    children: I.oppositeParty,
                                  }),
                                f.direction &&
                                  jsx("td", {
                                    className:
                                      "px-3 border-l rtl:border-l ltr:border-r border-gray-200 text-center font-bold",
                                    children: jsx("span", {
                                      className:
                                        I.direction === "in"
                                          ? "text-emerald-600"
                                          : I.direction === "out"
                                            ? "text-rose-600"
                                            : "text-blue-600",
                                      children: re.label,
                                    }),
                                  }),
                                f.itemsCount &&
                                  jsx("td", {
                                    className:
                                      "px-3 border-l rtl:border-l ltr:border-r border-gray-200 text-center font-mono font-bold text-slate-700",
                                    children: I.itemsCount,
                                  }),
                                f.amount &&
                                  jsx("td", {
                                    className:
                                      "px-3 border-l rtl:border-l ltr:border-r border-gray-200 text-left rtl:text-left ltr:text-right font-mono font-black text-slate-900",
                                    children: I.amount.toLocaleString("en-US", {
                                      minimumFractionDigits: 2,
                                    }),
                                  }),
                                f.userName &&
                                  jsx("td", {
                                    className:
                                      "px-3 border-l rtl:border-l ltr:border-r border-gray-200 text-slate-600 truncate max-w-[140px]",
                                    children: I.userName,
                                  }),
                                f.notes &&
                                  jsx("td", {
                                    className:
                                      "px-3 text-slate-500 truncate max-w-[200px]",
                                    title: I.notes,
                                    children: I.notes,
                                  }),
                              ],
                            },
                            I.id,
                          );
                        })
                      : jsx("tr", {
                          children: jsx("td", {
                            colSpan: 10,
                            className:
                              "h-32 text-center text-slate-400 font-bold",
                            children: o
                              ? "لا توجد حركات مطابقة لمعايير البحث في هذا الفرع"
                              : "No movement records found matching criteria",
                          }),
                        }),
                }),
              ],
            }),
          }),
          jsx("div", {
            className: cn(
              "p-3 space-y-3",
              l === "cards" ? "block" : "block sm:hidden",
            ),
            children:
              te.length > 0
                ? te.map((I) => {
                    const re = E(I.direction);
                    return jsxs(
                      "div",
                      {
                        className:
                          "bg-white border border-gray-300 rounded-xl p-3.5 shadow-2xs hover:shadow-xs transition relative space-y-2.5",
                        children: [
                          jsxs("div", {
                            className:
                              "flex items-start justify-between gap-2 border-b border-gray-100 pb-2",
                            children: [
                              jsxs("div", {
                                children: [
                                  jsxs("button", {
                                    onClick: () => W(I),
                                    className:
                                      "text-sm font-black text-[#FF6900] hover:underline flex items-center gap-1 font-mono cursor-pointer",
                                    children: [
                                      jsx("span", { children: I.docNo }),
                                      jsx(ExternalLink, { size: 12 }),
                                    ],
                                  }),
                                  jsx("span", {
                                    className:
                                      "text-xs font-bold text-slate-800 block mt-0.5",
                                    children: o ? I.docTypeAr : I.docTypeEn,
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className: "relative",
                                children: [
                                  jsx("button", {
                                    onClick: () => c(F === I.id ? null : I.id),
                                    className:
                                      "w-7 h-7 rounded-lg hover:bg-slate-100 text-slate-600 flex items-center justify-center transition cursor-pointer",
                                    children: jsx(EllipsisVertical, {
                                      size: 16,
                                    }),
                                  }),
                                  F === I.id &&
                                    jsx("div", {
                                      className:
                                        "absolute top-8 left-0 rtl:left-0 ltr:right-0 z-50 bg-white border border-gray-200 rounded-lg shadow-lg py-1 w-40 text-right rtl:text-right ltr:text-left",
                                      children: jsxs("button", {
                                        onClick: () => {
                                          (W(I), c(null));
                                        },
                                        className:
                                          "w-full px-3 py-2 text-xs font-bold text-slate-700 hover:bg-orange-50 hover:text-[#FF6900] flex items-center gap-2",
                                        children: [
                                          jsx(Eye, { size: 14 }),
                                          jsx("span", {
                                            children: o
                                              ? "فتح المستند"
                                              : "Open Doc",
                                          }),
                                        ],
                                      }),
                                    }),
                                ],
                              }),
                            ],
                          }),
                          jsxs("div", {
                            className: "grid grid-cols-2 gap-2 text-[11px]",
                            children: [
                              jsxs("div", {
                                children: [
                                  jsx("span", {
                                    className:
                                      "text-slate-400 block font-medium",
                                    children: o ? "التاريخ والوقت:" : "Date:",
                                  }),
                                  jsxs("span", {
                                    className:
                                      "font-mono text-slate-700 font-bold",
                                    children: [I.date, " ", I.time],
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                children: [
                                  jsx("span", {
                                    className:
                                      "text-slate-400 block font-medium",
                                    children: o ? "الاتجاه:" : "Direction:",
                                  }),
                                  jsx("span", {
                                    className: cn(
                                      "font-bold",
                                      I.direction === "in"
                                        ? "text-emerald-600"
                                        : I.direction === "out"
                                          ? "text-rose-600"
                                          : "text-blue-600",
                                    ),
                                    children: re.label,
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className: "col-span-2",
                                children: [
                                  jsx("span", {
                                    className:
                                      "text-slate-400 block font-medium",
                                    children: o ? "الجهة / الحساب:" : "Party:",
                                  }),
                                  jsx("span", {
                                    className:
                                      "text-slate-800 font-bold truncate block",
                                    children: I.oppositeParty,
                                  }),
                                ],
                              }),
                            ],
                          }),
                          jsxs("div", {
                            className:
                              "pt-2 border-t border-gray-100 flex items-center justify-between text-xs",
                            children: [
                              jsx("span", {
                                className:
                                  "text-slate-500 font-medium truncate max-w-[140px] text-[10px]",
                                children: I.userName,
                              }),
                              jsxs("div", {
                                className:
                                  "text-left rtl:text-left ltr:text-right",
                                children: [
                                  jsx("span", {
                                    className:
                                      "font-mono font-black text-slate-900 text-sm",
                                    children: I.amount.toLocaleString("en-US", {
                                      minimumFractionDigits: 2,
                                    }),
                                  }),
                                  jsx("span", {
                                    className:
                                      "text-[10px] text-slate-400 ml-1 rtl:mr-1",
                                    children: o ? "ج.م" : "EGP",
                                  }),
                                ],
                              }),
                            ],
                          }),
                        ],
                      },
                      I.id,
                    );
                  })
                : jsx("div", {
                    className:
                      "py-12 text-center text-slate-400 font-bold text-xs",
                    children: o ? "لا توجد حركات لعرضها" : "No records found",
                  }),
          }),
          jsxs("div", {
            className:
              "px-4 py-3 bg-slate-50/80 border-t border-gray-300 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs",
            children: [
              jsx("div", {
                className: "text-slate-500 font-bold",
                children: o
                  ? jsxs(Fragment, {
                      children: [
                        "عرض ",
                        jsx("span", {
                          className: "font-mono text-slate-800 font-black",
                          children: fe.length > 0 ? (x - 1) * u + 1 : 0,
                        }),
                        " إلى ",
                        jsx("span", {
                          className: "font-mono text-slate-800 font-black",
                          children: Math.min(x * u, fe.length),
                        }),
                        " من إجمالي ",
                        jsx("span", {
                          className: "font-mono text-[#FF6900] font-black",
                          children: fe.length,
                        }),
                        " حركة",
                      ],
                    })
                  : jsxs(Fragment, {
                      children: [
                        "Showing ",
                        fe.length > 0 ? (x - 1) * u + 1 : 0,
                        " to ",
                        Math.min(x * u, fe.length),
                        " of ",
                        fe.length,
                        " records",
                      ],
                    }),
              }),
              jsxs("div", {
                className: "flex items-center gap-2",
                children: [
                  jsxs("div", {
                    className:
                      "flex items-center gap-1 text-slate-500 font-bold mr-2 rtl:mr-0 rtl:ml-2",
                    children: [
                      jsxs("span", { children: [o ? "عرض" : "Rows", ":"] }),
                      jsxs("select", {
                        value: u,
                        onChange: (I) => {
                          (y(Number(I.target.value)), j(1));
                        },
                        className:
                          "bg-white border border-gray-300 rounded px-1.5 py-1 text-xs font-bold text-slate-700 outline-none focus:border-[#FF6900] cursor-pointer",
                        children: [
                          jsx("option", { value: 5, children: "5" }),
                          jsx("option", { value: 10, children: "10" }),
                          jsx("option", { value: 20, children: "20" }),
                          jsx("option", { value: 50, children: "50" }),
                        ],
                      }),
                    ],
                  }),
                  jsxs("div", {
                    className: "flex items-center gap-1",
                    children: [
                      jsx("button", {
                        disabled: x === 1,
                        onClick: () => j((I) => Math.max(1, I - 1)),
                        className:
                          "p-1.5 border border-gray-300 hover:border-[#FF6900] disabled:opacity-40 rounded bg-white text-slate-600 hover:text-[#FF6900] transition cursor-pointer disabled:pointer-events-none",
                        children: o
                          ? jsx(ChevronRight, { size: 14 })
                          : jsx(ChevronLeft, { size: 14 }),
                      }),
                      jsxs("span", {
                        className:
                          "px-2.5 py-1 bg-white border border-gray-300 rounded font-mono font-bold text-slate-700 text-xs",
                        children: [x, " / ", V],
                      }),
                      jsx("button", {
                        disabled: x === V,
                        onClick: () => j((I) => Math.min(V, I + 1)),
                        className:
                          "p-1.5 border border-gray-300 hover:border-[#FF6900] disabled:opacity-40 rounded bg-white text-slate-600 hover:text-[#FF6900] transition cursor-pointer disabled:pointer-events-none",
                        children: o
                          ? jsx(ChevronLeft, { size: 14 })
                          : jsx(ChevronRight, { size: 14 }),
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
            "fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs",
          dir: o ? "rtl" : "ltr",
          children: jsxs(motion.div, {
            initial: { opacity: 0, scale: 0.95 },
            animate: { opacity: 1, scale: 1 },
            className:
              "bg-white rounded-xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh] border border-gray-200",
            children: [
              jsxs("div", {
                className:
                  "px-4 bg-[#FF6900] text-white flex items-center justify-between rounded-t-xl h-[48px] sm:h-[56px] shrink-0",
                children: [
                  jsxs("div", {
                    className: "flex items-center gap-2.5",
                    children: [
                      jsx("div", {
                        className:
                          "w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center shrink-0",
                        children: jsx(FileText, {
                          size: 18,
                          className: "text-white",
                        }),
                      }),
                      jsxs("div", {
                        children: [
                          jsx("h3", {
                            className:
                              "text-sm sm:text-base font-black text-white leading-tight",
                            children: o
                              ? `معاينة مستند: ${B.docNo}`
                              : `Document Viewer: ${B.docNo}`,
                          }),
                          jsx("span", {
                            className:
                              "text-[10px] text-white/90 font-bold block",
                            children: o ? B.docTypeAr : B.docTypeEn,
                          }),
                        ],
                      }),
                    ],
                  }),
                  jsx("button", {
                    onClick: () => W(null),
                    className:
                      "w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer",
                    children: jsx(XIcon, { size: 18 }),
                  }),
                ],
              }),
              jsxs("div", {
                className:
                  "p-4 sm:p-6 overflow-y-auto overflow-x-hidden flex-1 space-y-4",
                children: [
                  jsxs("div", {
                    className:
                      "bg-slate-50 border border-gray-200 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs",
                    children: [
                      jsxs("div", {
                        children: [
                          jsx("span", {
                            className:
                              "text-slate-400 block text-[10px] font-bold",
                            children: o ? "الفرع:" : "Branch:",
                          }),
                          jsx("span", {
                            className: "font-bold text-slate-800",
                            children: B.branchName,
                          }),
                        ],
                      }),
                      jsxs("div", {
                        children: [
                          jsx("span", {
                            className:
                              "text-slate-400 block text-[10px] font-bold",
                            children: o ? "التاريخ والوقت:" : "Date:",
                          }),
                          jsxs("span", {
                            className: "font-mono font-bold text-slate-800",
                            children: [B.date, " ", B.time],
                          }),
                        ],
                      }),
                      jsxs("div", {
                        children: [
                          jsx("span", {
                            className:
                              "text-slate-400 block text-[10px] font-bold",
                            children: o ? "الجهة المقابلة:" : "Opposite Party:",
                          }),
                          jsx("span", {
                            className: "font-bold text-slate-800",
                            children: B.oppositeParty,
                          }),
                        ],
                      }),
                      jsxs("div", {
                        children: [
                          jsx("span", {
                            className:
                              "text-slate-400 block text-[10px] font-bold",
                            children: o ? "المستخدم المنشئ:" : "Created By:",
                          }),
                          jsx("span", {
                            className: "font-bold text-slate-800",
                            children: B.userName,
                          }),
                        ],
                      }),
                    ],
                  }),
                  jsxs("div", {
                    children: [
                      jsxs("h4", {
                        className:
                          "text-xs font-black text-slate-800 mb-2 flex items-center gap-1.5",
                        children: [
                          jsx(Layers, {
                            size: 14,
                            className: "text-[#FF6900]",
                          }),
                          jsx("span", {
                            children: o
                              ? "بنود وأصناف المستند"
                              : "Document Items & Lines",
                          }),
                        ],
                      }),
                      jsx("div", {
                        className:
                          "border border-gray-200 rounded-lg overflow-hidden",
                        children: jsxs("table", {
                          className:
                            "w-full text-xs text-right rtl:text-right ltr:text-left",
                          children: [
                            jsx("thead", {
                              className:
                                "bg-slate-100 text-slate-700 font-bold h-8",
                              children: jsxs("tr", {
                                children: [
                                  jsx("th", {
                                    className: "px-3",
                                    children: o ? "كود الصنف" : "Code",
                                  }),
                                  jsx("th", {
                                    className: "px-3",
                                    children: o ? "اسم الصنف" : "Item Name",
                                  }),
                                  jsx("th", {
                                    className: "px-3 text-center",
                                    children: o ? "الكمية" : "Qty",
                                  }),
                                  jsx("th", {
                                    className:
                                      "px-3 text-left rtl:text-left ltr:text-right",
                                    children: o ? "السعر" : "Price",
                                  }),
                                  jsx("th", {
                                    className:
                                      "px-3 text-left rtl:text-left ltr:text-right",
                                    children: o ? "الإجمالي" : "Total",
                                  }),
                                ],
                              }),
                            }),
                            jsx("tbody", {
                              className: "divide-y divide-gray-200",
                              children:
                                B.items && B.items.length > 0
                                  ? B.items.map((I, re) =>
                                      jsxs(
                                        "tr",
                                        {
                                          className: "h-9 hover:bg-slate-50",
                                          children: [
                                            jsx("td", {
                                              className:
                                                "px-3 font-mono font-bold text-slate-600",
                                              children: I.code,
                                            }),
                                            jsx("td", {
                                              className:
                                                "px-3 font-bold text-slate-800",
                                              children: I.name,
                                            }),
                                            jsx("td", {
                                              className:
                                                "px-3 text-center font-mono font-bold text-slate-700",
                                              children: I.qty,
                                            }),
                                            jsx("td", {
                                              className:
                                                "px-3 text-left rtl:text-left ltr:text-right font-mono text-slate-600",
                                              children:
                                                I.price.toLocaleString(),
                                            }),
                                            jsx("td", {
                                              className:
                                                "px-3 text-left rtl:text-left ltr:text-right font-mono font-bold text-slate-900",
                                              children:
                                                I.total.toLocaleString(),
                                            }),
                                          ],
                                        },
                                        re,
                                      ),
                                    )
                                  : jsx("tr", {
                                      children: jsx("td", {
                                        colSpan: 5,
                                        className:
                                          "py-4 text-center text-slate-400",
                                        children: o
                                          ? "لا توجد تفاصيل أصناف مخزنية مسجلة"
                                          : "No items recorded",
                                      }),
                                    }),
                            }),
                            jsx("tfoot", {
                              className:
                                "bg-orange-50/60 font-black text-slate-900 border-t border-orange-200",
                              children: jsxs("tr", {
                                children: [
                                  jsx("td", {
                                    colSpan: 2,
                                    className: "px-3 py-2 text-slate-700",
                                    children: o
                                      ? "إجمالي المستند"
                                      : "Document Total",
                                  }),
                                  jsx("td", {
                                    className:
                                      "px-3 py-2 text-center font-mono",
                                    children: B.totalQty,
                                  }),
                                  jsx("td", { className: "px-3 py-2" }),
                                  jsxs("td", {
                                    className:
                                      "px-3 py-2 text-left rtl:text-left ltr:text-right font-mono text-sm text-[#FF6900]",
                                    children: [
                                      B.amount.toLocaleString("en-US", {
                                        minimumFractionDigits: 2,
                                      }),
                                      " ",
                                      o ? "ج.م" : "EGP",
                                    ],
                                  }),
                                ],
                              }),
                            }),
                          ],
                        }),
                      }),
                    ],
                  }),
                  B.notes &&
                    jsxs("div", {
                      className:
                        "p-3 bg-slate-50 border border-gray-200 rounded-lg text-xs",
                      children: [
                        jsx("span", {
                          className: "font-bold text-slate-500 block mb-0.5",
                          children: o ? "ملاحظات المستند:" : "Notes:",
                        }),
                        jsx("p", {
                          className: "text-slate-700 font-medium",
                          children: B.notes,
                        }),
                      ],
                    }),
                ],
              }),
              jsxs("div", {
                className:
                  "px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0",
                children: [
                  jsx("button", {
                    onClick: () => W(null),
                    className:
                      "px-4 h-[36px] bg-white border border-gray-300 text-slate-700 font-bold rounded-lg text-xs hover:bg-gray-50 transition cursor-pointer",
                    children: o ? "إغلاق المعاينة" : "Close Preview",
                  }),
                  jsxs("button", {
                    onClick: () => window.print(),
                    className:
                      "px-4 h-[36px] bg-[#FF6900] hover:bg-[#e05d00] text-white font-bold rounded-lg text-xs transition flex items-center gap-1.5 cursor-pointer",
                    children: [
                      jsx(Download, { size: 14 }),
                      jsx("span", {
                        children: o
                          ? "طباعة / تصدير المستند"
                          : "Print / Export",
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        }),
      jsx(ColumnCustomizerModal, {
        isOpen: g,
        onClose: () => w(false),
        customColumnLabels: {
          docNo: { en: "Doc No.", ar: "رقم المستند" },
          docType: { en: "Movement Type", ar: "نوع الحركة" },
          date: { en: "Date & Time", ar: "التاريخ والوقت" },
          oppositeParty: {
            en: "Opposite Party",
            ar: "الجهة المقابلة / الحساب",
          },
          direction: { en: "Direction", ar: "الاتجاه" },
          itemsCount: { en: "Items Count", ar: "الأصناف" },
          amount: { en: "Amount", ar: "القيمة" },
          userName: { en: "User", ar: "المستخدم" },
          notes: { en: "Notes", ar: "البيان وملاحظات" },
        },
        visibleColumns: f,
        setVisibleColumns: Z,
        lang: t,
      }),
    ],
  });
}
