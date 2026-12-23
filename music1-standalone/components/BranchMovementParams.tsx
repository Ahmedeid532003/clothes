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

export default function BranchMovementParams({
  lang: t,
  onClose: a,
  onSubmit: n,
}) {
  const o = t === "ar";
  const [l, setBranches] = React.useState([
      {
        id: "all",
        nameAr: "كل الفروع والمخازن",
        nameEn: "All Branches & Warehouses",
      },
    ]);
  const [i, p] = React.useState("all");
  React.useEffect(() => {
    const stop = subscribeStudioOrgReady(() => {
      void loadStudioBranchOptions()
        .then((rows) => {
          if (rows?.length) {
            setBranches(rows.map((b) => ({ id: b.id, nameAr: b.nameAr, nameEn: b.nameEn })));
            p((prev) => (rows.some((b) => b.id === prev) ? prev : rows[0].id));
          }
        })
        .catch((e) => console.error(e));
    });
    return stop;
  }, []);
  const r = [
      { id: "all", nameAr: "كل الحركات", nameEn: "All Movements" },
      { id: "sales", nameAr: "فاتورة مبيعات", nameEn: "Sales Invoice" },
      { id: "sales_return", nameAr: "مرتجع مبيعات", nameEn: "Sales Return" },
      { id: "purchase", nameAr: "فاتورة مشتريات", nameEn: "Purchase Invoice" },
      {
        id: "purchase_return",
        nameAr: "مرتد مشتريات",
        nameEn: "Purchase Return",
      },
      { id: "transfer_in", nameAr: "إذن تحويل (وارد)", nameEn: "Transfer In" },
      {
        id: "transfer_out",
        nameAr: "إذن تحويل (صادر)",
        nameEn: "Transfer Out",
      },
      {
        id: "item_addition",
        nameAr: "إذن إضافة مخزنية",
        nameEn: "Stock Addition",
      },
      { id: "item_issue", nameAr: "إذن صرف مخزني", nameEn: "Stock Issue" },
      {
        id: "item_destruction",
        nameAr: "إذن إهلاك وهالك",
        nameEn: "Stock Destruction",
      },
      {
        id: "settlement",
        nameAr: "تسوية مخزنية وجردية",
        nameEn: "Inventory Settlement",
      },
      {
        id: "accounting_entry",
        nameAr: "قيود يومية ومحاسبية",
        nameEn: "Accounting Entry",
      },
    ],

    [x, j] = React.useState("all"),
    u = new Date().toISOString().split("T")[0],
    y = new Date(Date.now() - 720 * 60 * 60 * 1e3).toISOString().split("T")[0],
    [g, w] = React.useState(y),
    [k, M] = React.useState(u),
    F = (c) => {
      c && c.preventDefault();
      const T = l.find((B) => B.id === i) || l[1],
        se = r.find((B) => B.id === x) || r[0];
      n({
        branchId: i,
        branchNameAr: T.nameAr,
        branchNameEn: T.nameEn,
        movementType: x,
        movementTypeNameAr: se.nameAr,
        movementTypeNameEn: se.nameEn,
        fromDate: g,
        toDate: k,
      });
    };
  return jsx("div", {
    className:
      "fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs",
    dir: o ? "rtl" : "ltr",
    children: jsxs(motion.div, {
      initial: { opacity: 0, scale: 0.95, y: 10 },
      animate: { opacity: 1, scale: 1, y: 0 },
      className:
        "bg-white rounded-xl shadow-2xl w-full max-w-xl overflow-hidden flex flex-col max-h-[90vh] border border-gray-200",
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
                  children: jsx(Activity, {
                    size: 18,
                    className: "text-white",
                  }),
                }),
                jsxs("div", {
                  children: [
                    jsx("h2", {
                      className:
                        "text-[13px] sm:text-[15px] font-black leading-tight text-white",
                      children: o
                        ? "معاملات تقرير حركة فرع"
                        : "Branch Movement Report Parameters",
                    }),
                    jsx("p", {
                      className:
                        "text-[10px] sm:text-[11px] font-medium text-white/90 leading-tight",
                      children: o
                        ? "كشف شامل لكافة حركات الفرع والمستندات والقيود"
                        : "Comprehensive branch movements, vouchers and ledger logs",
                    }),
                  ],
                }),
              ],
            }),
            jsx("button", {
              onClick: a,
              className:
                "w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer",
              children: jsx(XIcon, { size: 18 }),
            }),
          ],
        }),
        jsxs("form", {
          onSubmit: F,
          className:
            "p-4 sm:p-6 overflow-y-auto overflow-x-hidden flex-1 space-y-4",
          children: [
            jsxs("div", {
              className: "space-y-1.5",
              children: [
                jsxs("label", {
                  className:
                    "text-xs font-black text-slate-700 flex items-center gap-1.5",
                  children: [
                    jsx(Building2, { className: "w-4 h-4 text-[#FF6900]" }),
                    jsx("span", {
                      children: o
                        ? "اختر الفرع / المخزن المطلوب *"
                        : "Select Target Branch / Warehouse *",
                    }),
                  ],
                }),
                jsx("select", {
                  value: i,
                  onChange: (c) => p(c.target.value),
                  className:
                    "w-full h-[40px] px-3 bg-slate-50 hover:bg-white border border-gray-300 rounded-[6px] text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white transition-colors cursor-pointer",
                  children: l.map((c) =>
                    jsx(
                      "option",
                      { value: c.id, children: o ? c.nameAr : c.nameEn },
                      c.id,
                    ),
                  ),
                }),
              ],
            }),
            jsxs("div", {
              className: "space-y-1.5",
              children: [
                jsxs("label", {
                  className:
                    "text-xs font-black text-slate-700 flex items-center gap-1.5",
                  children: [
                    jsx(Calendar, { className: "w-4 h-4 text-[#FF6900]" }),
                    jsx("span", {
                      children: o
                        ? "الفترة الزمنية (ما بين تاريخين) *"
                        : "Date Range (From - To) *",
                    }),
                  ],
                }),
                jsxs("div", {
                  className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
                  children: [
                    jsxs("div", {
                      children: [
                        jsx("span", {
                          className:
                            "text-[11px] font-bold text-slate-500 block mb-1",
                          children: o ? "من تاريخ:" : "From Date:",
                        }),
                        jsx("input", {
                          type: "date",
                          value: g,
                          onChange: (c) => w(c.target.value),
                          required: true,
                          className:
                            "w-full h-[40px] px-3 bg-slate-50 hover:bg-white border border-gray-300 rounded-[6px] text-xs font-bold font-mono text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white transition-colors",
                        }),
                      ],
                    }),
                    jsxs("div", {
                      children: [
                        jsx("span", {
                          className:
                            "text-[11px] font-bold text-slate-500 block mb-1",
                          children: o ? "إلى تاريخ:" : "To Date:",
                        }),
                        jsx("input", {
                          type: "date",
                          value: k,
                          onChange: (c) => M(c.target.value),
                          required: true,
                          className:
                            "w-full h-[40px] px-3 bg-slate-50 hover:bg-white border border-gray-300 rounded-[6px] text-xs font-bold font-mono text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white transition-colors",
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
            jsxs("div", {
              className: "space-y-1.5",
              children: [
                jsxs("label", {
                  className:
                    "text-xs font-black text-slate-700 flex items-center gap-1.5",
                  children: [
                    jsx(Settings, {
                      className: "w-4 h-4 text-[#FF6900]",
                    }),
                    jsx("span", {
                      children: o
                        ? "نوع الحركة المطلوبة *"
                        : "Movement Type Filter *",
                    }),
                  ],
                }),
                jsx("select", {
                  value: x,
                  onChange: (c) => j(c.target.value),
                  className:
                    "w-full h-[40px] px-3 bg-slate-50 hover:bg-white border border-gray-300 rounded-[6px] text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:bg-white transition-colors cursor-pointer",
                  children: r.map((c) =>
                    jsx(
                      "option",
                      { value: c.id, children: o ? c.nameAr : c.nameEn },
                      c.id,
                    ),
                  ),
                }),
              ],
            }),
            jsxs("div", {
              className:
                "p-3 bg-orange-50/60 border border-orange-200/60 rounded-lg text-[11px] font-medium text-slate-600 leading-relaxed space-y-1",
              children: [
                jsxs("p", {
                  className: "font-bold text-[#FF6900] flex items-center gap-1",
                  children: [
                    jsx("span", { children: "💡" }),
                    jsx("span", {
                      children: o
                        ? "ملاحظة الفحص المحاسبي والمخزني:"
                        : "Auditing Note:",
                    }),
                  ],
                }),
                jsx("p", {
                  children: o
                    ? "يشمل التقرير حركات المبيعات، المرتجعات، المشتريات، أذون التحويل، الإهلاك، الصرف والإضافة، التسويات، والقيود المحاسبية للفرع المختار، مع روابط تفاعلية لفتح وفحص أصل كل مستند."
                    : "Includes sales, returns, purchases, transfers, destruction, issues, additions, settlements, and journal entries for the selected branch with clickable document viewer links.",
                }),
              ],
            }),
          ],
        }),
        jsxs("div", {
          className:
            "px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0",
          children: [
            jsxs("button", {
              type: "button",
              onClick: a,
              className:
                "flex items-center justify-center gap-1.5 px-4 h-[36px] border border-gray-300 text-slate-600 bg-white hover:bg-gray-50 rounded-[5px] text-[12px] font-bold transition cursor-pointer shadow-xs active:scale-95",
              children: [
                o
                  ? jsx(ArrowRight, { size: 14, className: "opacity-70" })
                  : jsx(ArrowLeft, { size: 14, className: "opacity-70" }),
                jsx("span", {
                  children: o ? "إلغاء ورجوع" : "Cancel & Return",
                }),
              ],
            }),
            jsxs("button", {
              type: "button",
              onClick: F,
              className:
                "px-6 h-[36px] bg-[#FF6900] hover:bg-[#e05d00] text-white font-black rounded-[6px] text-[12px] shadow-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer active:scale-95",
              children: [
                jsx(Check, { size: 14, strokeWidth: 3 }),
                jsx("span", {
                  children: o ? "عرض التقرير" : "Generate Report",
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  });
}
