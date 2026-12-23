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

import BarcodeDocsPickerModal from "./BarcodeDocsPickerModal";
import { printBarcodeLabels } from "@/lib/print/barcodeLabelsPrint";

const BARCODE_PAPER_SIZES = [
  {
    id: "thermal_roll",
    nameAr: "رول حرارى",
    nameEn: "Thermal Roll",
    options: [
      {
        id: "roll_55x40",
        nameAr: "مم - رول حرارى ميزان وسوبرماركت 55×40",
        nameEn: "Thermal Roll Scale & Supermarket 55×40 mm",
        dim: "55x40",
      },
      {
        id: "roll_50x38",
        nameAr: "مم - رول حرارى موازين قياسى 50×38",
        nameEn: "Thermal Roll Standard Scale 50×38 mm",
        dim: "50x38",
      },
      {
        id: "roll_28x40",
        nameAr: "مم - رول حرارى أسعار ومنتجات صغير 28×40",
        nameEn: "Thermal Roll Prices & Mini Products 28×40 mm",
        dim: "28x40",
      },
      {
        id: "roll_40x40",
        nameAr: "مم - رول حرارى ملصق مربع متوسط 40×40",
        nameEn: "Thermal Roll Medium Square 40×40 mm",
        dim: "40x40",
      },
      {
        id: "roll_38x25",
        nameAr: "مم - رول حرارى باركود واقتصادي صغير 38×25",
        nameEn: "Thermal Roll Barcode & Compact Economy 38×25 mm",
        dim: "38x25",
      },
      {
        id: "roll_25x50",
        nameAr: "مم - رول حرارى مستطيل لبيانات المنتج 25×50",
        nameEn: "Thermal Roll Product Info Rectangular 25×50 mm",
        dim: "25x50",
      },
      {
        id: "roll_50x50",
        nameAr: "مم - رول حرارى مربع للمنتجات المتوسطة 50×50",
        nameEn: "Thermal Roll Square for Medium Products 50×50 mm",
        dim: "50x50",
      },
      {
        id: "roll_13x55",
        nameAr: "مم - رول حرارى ملصقات مجوهرات ونظارات 13×55",
        nameEn: "Thermal Roll Jewelry & Eyewear 13×55 mm",
        dim: "13x55",
      },
    ],
  },
  {
    id: "a4_divided",
    nameAr: "ورق A4 مقسم ( المحجوب )",
    nameEn: "A4 Divided Sheets (Pre-cut)",
    options: [
      {
        id: "a4_cut_1",
        count: 1,
        dim: "21.0 × 29.7",
        nameAr: "1 ملصق في الصفحة (21.0 × 29.7 سم)",
        nameEn: "1 label/page (21.0 × 29.7 cm)",
      },
      {
        id: "a4_cut_2",
        count: 2,
        dim: "21.0 × 14.85",
        nameAr: "2 ملصق في الصفحة (21.0 × 14.85 سم)",
        nameEn: "2 labels/page (21.0 × 14.85 cm)",
      },
      {
        id: "a4_cut_4",
        count: 4,
        dim: "10.5 × 14.85",
        nameAr: "4 ملصقات في الصفحة (10.5 × 14.85 سم)",
        nameEn: "4 labels/page (10.5 × 14.85 cm)",
      },
      {
        id: "a4_cut_6",
        count: 6,
        dim: "10.5 × 9.9",
        nameAr: "6 ملصقات في الصفحة (10.5 × 9.9 سم)",
        nameEn: "6 labels/page (10.5 × 9.9 cm)",
      },
      {
        id: "a4_cut_8",
        count: 8,
        dim: "10.5 × 7.4",
        nameAr: "8 ملصقات في الصفحة (10.5 × 7.4 سم)",
        nameEn: "8 labels/page (10.5 × 7.4 cm)",
      },
      {
        id: "a4_cut_10",
        count: 10,
        dim: "10.5 × 5.94",
        nameAr: "10 ملصقات في الصفحة (10.5 × 5.94 سم)",
        nameEn: "10 labels/page (10.5 × 5.94 cm)",
      },
      {
        id: "a4_cut_12",
        count: 12,
        dim: "10.5 × 4.95",
        nameAr: "12 ملصق في الصفحة (10.5 × 4.95 سم)",
        nameEn: "12 labels/page (10.5 × 4.95 cm)",
      },
      {
        id: "a4_cut_12_b",
        count: 12,
        dim: "7.0 × 7.42",
        nameAr: "12 ملصق في الصفحة (7.0 × 7.42 سم)",
        nameEn: "12 labels/page (7.0 × 7.42 cm)",
      },
      {
        id: "a4_cut_14",
        count: 14,
        dim: "10.5 × 4.24",
        nameAr: "14 ملصق في الصفحة (10.5 × 4.24 سم)",
        nameEn: "14 labels/page (10.5 × 4.24 cm)",
      },
      {
        id: "a4_cut_16_a",
        count: 16,
        dim: "10.5 × 3.7",
        nameAr: "16 ملصق في الصفحة (10.5 × 3.7 سم)",
        nameEn: "16 labels/page (10.5 × 3.7 cm)",
      },
      {
        id: "a4_cut_16_b",
        count: 16,
        dim: "10.5 × 3.5",
        nameAr: "16 ملصق في الصفحة (10.5 × 3.5 سم)",
        nameEn: "16 labels/page (10.5 × 3.5 cm)",
      },
      {
        id: "a4_cut_16_c",
        count: 16,
        dim: "5.25 × 7.42",
        nameAr: "16 ملصق في الصفحة (5.25 × 7.42 سم)",
        nameEn: "16 labels/page (5.25 × 7.42 cm)",
      },
      {
        id: "a4_cut_21_a",
        count: 21,
        dim: "7.0 × 4.24",
        nameAr: "21 ملصق في الصفحة (7.0 × 4.24 سم)",
        nameEn: "21 labels/page (7.0 × 4.24 cm)",
      },
      {
        id: "a4_cut_21_b",
        count: 21,
        dim: "6.35 × 3.81",
        nameAr: "21 ملصق في الصفحة (6.35 × 3.81 سم)",
        nameEn: "21 labels/page (6.35 × 3.81 cm)",
      },
      {
        id: "a4_cut_24_a",
        count: 24,
        dim: "7.0 × 3.7",
        nameAr: "24 ملصق في الصفحة (7.0 × 3.7 سم)",
        nameEn: "24 labels/page (7.0 × 3.7 cm)",
      },
      {
        id: "a4_cut_24_b",
        count: 24,
        dim: "5.25 × 4.95",
        nameAr: "24 ملصق في الصفحة (5.25 × 4.95 سم)",
        nameEn: "24 labels/page (5.25 × 4.95 cm)",
      },
      {
        id: "a4_cut_27",
        count: 27,
        dim: "7.0 × 3.0",
        nameAr: "27 ملصق في الصفحة (7.0 × 3.0 سم)",
        nameEn: "27 labels/page (7.0 × 3.0 cm)",
      },
      {
        id: "a4_cut_28",
        count: 28,
        dim: "5.25 × 4.24",
        nameAr: "28 ملصق في الصفحة (5.25 × 4.24 سم)",
        nameEn: "28 labels/page (5.25 × 4.24 cm)",
      },
      {
        id: "a4_cut_32",
        count: 32,
        dim: "5.03 × 3.3",
        nameAr: "32 ملصق في الصفحة (5.03 × 3.3 سم)",
        nameEn: "32 labels/page (5.03 × 3.3 cm)",
      },
      {
        id: "a4_cut_33",
        count: 33,
        dim: "7.0 × 2.54",
        nameAr: "33 ملصق في الصفحة (7.0 × 2.54 سم)",
        nameEn: "33 labels/page (7.0 × 2.54 cm)",
      },
      {
        id: "a4_cut_36_a",
        count: 36,
        dim: "7.0 × 2.47",
        nameAr: "36 ملصق في الصفحة (7.0 × 2.47 سم)",
        nameEn: "36 labels/page (7.0 × 2.47 cm)",
      },
      {
        id: "a4_cut_36_b",
        count: 36,
        dim: "3.0 × 4.4",
        nameAr: "36 ملصق في الصفحة (3.0 × 4.4 سم)",
        nameEn: "36 labels/page (3.0 × 4.4 cm)",
      },
      {
        id: "a4_cut_40",
        count: 40,
        dim: "5.25 × 2.97",
        nameAr: "40 ملصق في الصفحة (5.25 × 2.97 سم)",
        nameEn: "40 labels/page (5.25 × 2.97 cm)",
      },
      {
        id: "a4_cut_42",
        count: 42,
        dim: "3.20 × 4.0",
        nameAr: "42 ملصق في الصفحة (3.20 × 4.0 سم)",
        nameEn: "42 labels/page (3.20 × 4.0 cm)",
      },
      {
        id: "a4_cut_44",
        count: 44,
        dim: "4.85 × 2.54",
        nameAr: "44 ملصق في الصفحة (4.85 × 2.54 سم)",
        nameEn: "44 labels/page (4.85 × 2.54 cm)",
      },
      {
        id: "a4_cut_45",
        count: 45,
        dim: "4.0 × 3.0",
        nameAr: "45 ملصق في الصفحة (4.0 × 3.0 سم)",
        nameEn: "45 labels/page (4.0 × 3.0 cm)",
      },
      {
        id: "a4_cut_48",
        count: 48,
        dim: "3.50 × 3.7",
        nameAr: "48 ملصق في الصفحة (3.50 × 3.7 سم)",
        nameEn: "48 labels/page (3.50 × 3.7 cm)",
      },
      {
        id: "a4_cut_54",
        count: 54,
        dim: "7.0 × 1.65",
        nameAr: "54 ملصق في الصفحة (7.0 × 1.65 سم)",
        nameEn: "54 labels/page (7.0 × 1.65 cm)",
      },
      {
        id: "a4_cut_56",
        count: 56,
        dim: "5.25 × 2.1",
        nameAr: "56 ملصق في الصفحة (5.25 × 2.1 سم)",
        nameEn: "56 labels/page (5.25 × 2.1 cm)",
      },
      {
        id: "a4_cut_60",
        count: 60,
        dim: "4.20 × 2.4",
        nameAr: "60 ملصق في الصفحة (4.20 × 2.4 سم)",
        nameEn: "60 labels/page (4.20 × 2.4 cm)",
      },
      {
        id: "a4_cut_65",
        count: 65,
        dim: "3.80 × 2.12",
        nameAr: "65 ملصق في الصفحة (3.80 × 2.12 سم)",
        nameEn: "65 labels/page (3.80 × 2.12 cm)",
      },
      {
        id: "a4_cut_68",
        count: 68,
        dim: "4.85 × 1.69",
        nameAr: "68 ملصق في الصفحة (4.85 × 1.69 سم)",
        nameEn: "68 labels/page (4.85 × 1.69 cm)",
      },
      {
        id: "a4_cut_72",
        count: 72,
        dim: "3.50 × 2.47",
        nameAr: "72 ملصق في الصفحة (3.50 × 2.47 سم)",
        nameEn: "72 labels/page (3.50 × 2.47 cm)",
      },
      {
        id: "a4_cut_90",
        count: 90,
        dim: "4.20 × 1.65",
        nameAr: "90 ملصق في الصفحة (4.20 × 1.65 سم)",
        nameEn: "90 labels/page (4.20 × 1.65 cm)",
      },
      {
        id: "a4_cut_96",
        count: 96,
        dim: "3.50 × 1.85",
        nameAr: "96 ملصق في الصفحة (3.50 × 1.85 سم)",
        nameEn: "96 labels/page (3.50 × 1.85 cm)",
      },
      {
        id: "a4_cut_100",
        count: 100,
        dim: "3.70 × 1.34",
        nameAr: "100 ملصق في الصفحة (3.70 × 1.34 سم)",
        nameEn: "100 labels/page (3.70 × 1.34 cm)",
      },
      {
        id: "a4_cut_102_a",
        count: 102,
        dim: "3.50 × 1.7",
        nameAr: "102 ملصق في الصفحة (3.50 × 1.7 سم)",
        nameEn: "102 labels/page (3.50 × 1.7 cm)",
      },
      {
        id: "a4_cut_102_b",
        count: 102,
        dim: "3.50 × 1.74",
        nameAr: "102 ملصق في الصفحة (3.50 × 1.74 سم)",
        nameEn: "102 labels/page (3.50 × 1.74 cm)",
      },
      {
        id: "a4_cut_108_a",
        count: 108,
        dim: "3.50 × 1.48",
        nameAr: "108 ملصق في الصفحة (3.50 × 1.48 سم)",
        nameEn: "108 labels/page (3.50 × 1.48 cm)",
      },
      {
        id: "a4_cut_108_b",
        count: 108,
        dim: "2.33 × 2.47",
        nameAr: "108 ملصق في الصفحة (2.33 × 2.47 سم)",
        nameEn: "108 labels/page (2.33 × 2.47 cm)",
      },
      {
        id: "a4_cut_110",
        count: 110,
        dim: "3.80 × 1.27",
        nameAr: "110 ملصق في الصفحة (3.80 × 1.27 سم)",
        nameEn: "110 labels/page (3.80 × 1.27 cm)",
      },
      {
        id: "a4_cut_112",
        count: 112,
        dim: "2.62 × 2.1",
        nameAr: "112 ملصق في الصفحة (2.62 × 2.1 سم)",
        nameEn: "112 labels/page (2.62 × 2.1 cm)",
      },
      {
        id: "a4_cut_120_a",
        count: 120,
        dim: "3.50 × 1.48",
        nameAr: "120 ملصق في الصفحة (3.50 × 1.48 سم)",
        nameEn: "120 labels/page (3.50 × 1.48 cm)",
      },
      {
        id: "a4_cut_120_b",
        count: 120,
        dim: "4.20 × 1.22",
        nameAr: "120 ملصق في الصفحة (4.20 × 1.22 سم)",
        nameEn: "120 labels/page (4.20 × 1.22 cm)",
      },
      {
        id: "a4_cut_144_a",
        count: 144,
        dim: "3.50 × 1.23",
        nameAr: "144 ملصق في الصفحة (3.50 × 1.23 سم)",
        nameEn: "144 labels/page (3.50 × 1.23 cm)",
      },
      {
        id: "a4_cut_144_b",
        count: 144,
        dim: "3.50 × 1.22",
        nameAr: "144 ملصق في الصفحة (3.50 × 1.22 سم)",
        nameEn: "144 labels/page (3.50 × 1.22 cm)",
      },
      {
        id: "a4_cut_144_c",
        count: 144,
        dim: "3.16 × 1.15",
        nameAr: "144 ملصق في الصفحة (3.16 × 1.15 سم)",
        nameEn: "144 labels/page (3.16 × 1.15 cm)",
      },
    ],
  },
  {
    id: "a4_continuous",
    nameAr: "ورق A4 بدون تقسيم",
    nameEn: "A4 Continuous Sheet (Uncut)",
    options: [
      {
        id: "a4_full_manual",
        nameAr: "طباعه بمساحه الورقه والتقطيع يدوى",
        nameEn: "Full page print with manual cut",
      },
    ],
  },
];
const PRICE_PAPER_SIZES = [
  {
    id: "price_a4_paper",
    nameAr: "ملصق واحد بالورقه A4",
    nameEn: "1 Label / A4 Sheet",
    options: [
      {
        id: "price_a4_color",
        nameAr: "طباعه على ورق A4 ابيض / الوان",
        nameEn: "Print on A4 white / color paper",
      },
    ],
  },
  {
    id: "price_a5_paper",
    nameAr: "عدد 2 ملصق بالورقه الواحده A5",
    nameEn: "2 Labels / A4 Sheet (A5 each)",
    options: [
      {
        id: "price_a5_color",
        nameAr: "طباعه على ورق A4 ابيض / الوان",
        nameEn: "Print on A4 white / color paper",
      },
    ],
  },
  {
    id: "price_a6_paper",
    nameAr: "عدد 4 ملصق بالورقه الواحده A6",
    nameEn: "4 Labels / A4 Sheet (A6 each)",
    options: [
      {
        id: "price_a6_color",
        nameAr: "طباعه على ورق A4 ابيض / الوان",
        nameEn: "Print on A4 white / color paper",
      },
    ],
  },
];
const CLEARANCE_PAPER_SIZES = [
  {
    id: "clearance_a4_paper",
    nameAr: "ملصق واحد بالورقه A4",
    nameEn: "1 Label / A4 Sheet",
    options: [
      {
        id: "clearance_a4_color",
        nameAr: "طباعه على ورق A4 ابيض / الوان",
        nameEn: "Print on A4 white / color paper",
      },
    ],
  },
  {
    id: "clearance_a5_paper",
    nameAr: "عدد 2 ملصق بالورقه الواحده A5",
    nameEn: "2 Labels / A4 Sheet (A5 each)",
    options: [
      {
        id: "clearance_a5_color",
        nameAr: "طباعه على ورق A4 ابيض / الوان",
        nameEn: "Print on A4 white / color paper",
      },
    ],
  },
  {
    id: "clearance_a6_paper",
    nameAr: "عدد 4 ملصق بالورقه الواحده A6",
    nameEn: "4 Labels / A4 Sheet (A6 each)",
    options: [
      {
        id: "clearance_a6_color",
        nameAr: "طباعه على ورق A4 ابيض / الوان",
        nameEn: "Print on A4 white / color paper",
      },
    ],
  },
];
const Rh = BARCODE_PAPER_SIZES;
const $h = PRICE_PAPER_SIZES;
const _h = CLEARANCE_PAPER_SIZES;
export function BarcodePrintingTab({
  lang: t,
  products: a,
  selectedBranches: n,
}) {
  var pe, L;
  const [o, l] = React.useState(() => {
      const A = localStorage.getItem("barcode_default_print_type");
      return A === "price_tags" || A === "clearance_tags" || A === "barcode"
        ? A
        : "barcode";
    }),
    [r, i] = React.useState(
      () => localStorage.getItem("print_barcode_paper_size") || "thermal_roll",
    ),
    [p, x] = React.useState(
      () =>
        localStorage.getItem("barcode_default_clearance_title") ||
        "خصومات وعروووض الصيف",
    ),
    [j, u] = React.useState(
      () => localStorage.getItem("barcode_default_price_title") || "ماجى شوب",
    ),
    [y, g] = React.useState(() => {
      const A = localStorage.getItem("barcode_default_show_savings");
      return A !== null ? A === "true" : true;
    }),
    [w, k] = React.useState(() => {
      const A = localStorage.getItem("barcode_print_company_name");
      return A !== null ? A === "true" : true;
    }),
    [M, F] = React.useState(() => {
      const A = localStorage.getItem("barcode_print_branch_name");
      return A !== null ? A === "true" : true;
    }),
    [c, T] = React.useState(() => {
      const A = localStorage.getItem("barcode_print_supplier_short_name");
      return A !== null ? A === "true" : false;
    }),
    [se, B] = React.useState(() => {
      const A = localStorage.getItem("barcode_print_item_name");
      return A !== null ? A === "true" : true;
    }),
    [W, f] = React.useState(() => {
      const A = localStorage.getItem("barcode_print_item_model");
      return A !== null ? A === "true" : true;
    }),
    [Z, D] = React.useState(() => {
      const A = localStorage.getItem("barcode_print_item_barcode");
      return A !== null ? A === "true" : true;
    }),
    [fe, V] = React.useState(() => {
      const A = localStorage.getItem("barcode_print_alignment");
      return A === "right" || A === "center" || A === "left" ? A : "center";
    }),
    [te, ae] = React.useState(() => {
      const A = localStorage.getItem("barcode_print_font_size");
      return A === "regular" || A === "small" || A === "large" ? A : "regular";
    }),
    [_, oe] = React.useState(
      () => localStorage.getItem("barcode_print_label_type") || "roll_38x25",
    ),
    [ne, le] = React.useState(""),
    [b, he] = React.useState([]),
    [v, S] = React.useState(false),
    [E, I] = React.useState(false),
    [re, xe] = React.useState(1),
    [C, N] = React.useState(1),
    [q, Y] = React.useState(() => {
      const A = localStorage.getItem("barcode_default_stock_mode");
      return A === "current" || A === "all" ? A : "none";
    });
  React.useEffect(() => {
    if (b.length === 0) {
      const A = localStorage.getItem("barcode_default_stock_mode");
      he([]);
    }
  }, []);
  const de = {
      title:
        t === "ar"
          ? "طباعه ملصقات الاسعار والباركود"
          : "Print Price Labels and Barcode",
      description:
        t === "ar"
          ? "ادره تصميم وطباعه ملصقات اسعار مختلفه المقاسات وعروض الاسعار وطباعه الباركود بمقاسته المختلفه"
          : "Manage, design and print price labels of various sizes, price promotions, and barcode labels.",
      size: t === "ar" ? "مقاس الطباعة" : "Print Size",
      searchPlaceholder:
        t === "ar"
          ? "بحث بكود أو اسم أو باركود..."
          : "Search by code, name, or barcode...",
      name: t === "ar" ? "اسم الصنف" : "Item Name",
      stock: t === "ar" ? "الرصيد" : "Stock",
      printQty: t === "ar" ? "عدد الملصقات" : "Labels Count",
      print: t === "ar" ? "طباعة" : "Print",
      printFromDoc:
        t === "ar" ? "طباعه الملصقات من مستند" : "Print Labels From Document",
      preview: t === "ar" ? "معاينة الطباعة" : "Print Preview",
      row: t === "ar" ? "رقم الصف" : "Row Number",
      col: t === "ar" ? "رقم العمود" : "Column Number",
      cancel: t === "ar" ? "إلغاء" : "Cancel",
    },
    z = React.useMemo(
      () => (o === "price_tags" ? $h : o === "clearance_tags" ? _h : Rh),
      [o],
    );
  React.useEffect(() => {
    const A = z.map((ie) => ie.id);
    let Ne = r;
    A.includes(Ne) ||
      ((Ne = A[0]),
      i(Ne),
      localStorage.setItem("print_barcode_paper_size", Ne));
    const O = ((z.find((ie) => ie.id === Ne) || z[0])?.options || []).map(
      (ie) => ie.id,
    );
    if (!O.length) return;
    if (!O.includes(_)) {
      const ie = O[0];
      (oe(ie), localStorage.setItem("barcode_print_label_type", ie));
    }
  }, [o, z]);
  const $ = React.useMemo(() => z.find((A) => A.id === r) || z[0], [z, r]),
    H = React.useMemo(() => ($ ? $.options : []), [$]),
    P = (A) => {
      (i(A), localStorage.setItem("print_barcode_paper_size", A));
      const Ne = z.find((Ae) => Ae.id === A);
      if (Ne && Ne.options.length > 0) {
        const Ae = Ne.options[0].id;
        (oe(Ae), localStorage.setItem("barcode_print_label_type", Ae));
      }
    },
    U = React.useMemo(
      () =>
        ne
          ? a
              .filter(
                (A) =>
                  A.code.toLowerCase().includes(ne.toLowerCase()) ||
                  A.name.toLowerCase().includes(ne.toLowerCase()) ||
                  (A.barcode && A.barcode.includes(ne)),
              )
              .slice(0, 10)
          : [],
      [ne, a],
    ),
    X = (A) => A.qty || 0,
    K = (A) => {
      (he((Ne) => {
        const Ae = Ne.find((ie) => ie.id === A.id);
        let O = 1;
        return (
          q === "current"
            ? (O = be(A))
            : q === "all"
              ? (O = X(A))
              : (O = A.qty || 1),
          Ae
            ? Ne.map((ie) =>
                ie.id === A.id
                  ? { ...ie, printQty: q !== "none" ? O : ie.printQty + 1 }
                  : ie,
              )
            : [...Ne, { ...A, printQty: O }]
        );
      }),
        le(""));
    },
    G = (A) => {
      he((Ne) => Ne.filter((Ae) => Ae.id !== A));
    },
    Pe = (A, Ne) => {
      he((Ae) =>
        Ae.map((O) => (O.id === A ? { ...O, printQty: Math.max(0, Ne) } : O)),
      );
    },
    be = (A) => {
      if (n.includes("all")) return A.qty || 0;
      const Ne = n.length,
        Ae = A.qty || 0;
      if (Ne === 1) {
        const O = A.id.charCodeAt(A.id.length - 1);
        return Math.floor((Ae * ((O % 10) + 1)) / 15);
      }
      return Math.floor(Ae / 2);
    },
    me = (A) => {
      const Ne = [];
      (A.forEach((Ae) => {
        Ae.items &&
          Array.isArray(Ae.items) &&
          Ae.items.forEach((O, ie) => {
            var Me;
            Ne.push({
              id: `doc-${Ae.id}-${ie}`,
              code:
                O.code ||
                ((Me = O.barcode) == null ? undefined : Me.slice(-4)) ||
                `ITM-${ie + 1}`,
              barcode: O.barcode,
              name: O.nameAr || O.name || O.nameEn,
              nameAr: O.nameAr,
              nameEn: O.nameEn,
              qty: O.qty || 10,
              sellPrice: O.sellPrice || 100,
              offerPrice:
                O.offerPrice !== undefined
                  ? O.offerPrice
                  : O.sellPrice
                    ? O.sellPrice * 0.7
                    : undefined,
              printQty: O.qty || 5,
            });
          });
      }),
        Ne.length > 0 && he((Ae) => [...Ae, ...Ne]));
    };
  return jsxs("div", {
    className: cn("font-sans", t === "ar" && "rtl font-[Cairo] text-right"),
    children: [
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
                    jsx(Printer, {
                      className: "w-5 h-5 text-orange-500 shrink-0",
                    }),
                    jsx("span", { className: "truncate", children: de.title }),
                  ],
                }),
                jsx("p", {
                  className: "text-[10px] sm:text-xs text-slate-500 truncate",
                  children: de.description,
                }),
              ],
            }),
            jsx("div", {
              className: "flex items-center gap-2 shrink-0",
              children: jsxs("button", {
                onClick: () => S(true),
                className:
                  "flex items-center justify-center gap-1.5 px-3 h-[32px] bg-[#FF6900] text-white rounded-[5px] text-xs font-bold hover:bg-[#e55e00] transition-colors shadow-xs shrink-0 cursor-pointer",
                children: [
                  jsx(FileText, { className: "w-3.5 h-3.5 shrink-0" }),
                  jsx("span", {
                    className: "hidden sm:inline",
                    children: de.printFromDoc,
                  }),
                ],
              }),
            }),
          ],
        }),
      }),
      jsxs("div", {
        className: "-mx-[8px] flex flex-col lg:flex-row gap-5 items-start",
        children: [
          jsx("div", {
            className: "w-full lg:w-[320px] lg:shrink-0 order-1",
            children: jsxs("div", {
              className:
                "bg-white p-5 rounded-[8px] border border-gray-300 shadow-sm space-y-4",
              children: [
                jsx("div", {
                  className: "border-b border-gray-200 pb-3 space-y-2",
                  children: jsxs("div", {
                    className: "flex items-center justify-between gap-2",
                    children: [
                      jsx("span", {
                        className:
                          "text-xs font-bold text-slate-700 whitespace-nowrap",
                        children: t === "ar" ? "نوع الطباعة" : "Print Type",
                      }),
                      jsxs("div", {
                        className: "relative flex-1 max-w-[190px]",
                        children: [
                          jsxs("select", {
                            value: o,
                            onChange: (A) => {
                              const Ne = A.target.value;
                              if ((l(Ne), Ne === "price_tags")) {
                                const Ae =
                                  localStorage.getItem(
                                    "barcode_default_price_title",
                                  ) || "ماجى شوب";
                                (!j ||
                                  j === "خصومات وعروووض الصيف" ||
                                  j === "خصومـــات و عروض الصــــيف") &&
                                  u(Ae);
                              } else if (Ne === "clearance_tags") {
                                const Ae =
                                  localStorage.getItem(
                                    "barcode_default_clearance_title",
                                  ) || "خصومات وعروووض الصيف";
                                (!p || p === "ماجى شوب" || p === "اسم المحل") &&
                                  x(Ae);
                                const O = localStorage.getItem(
                                  "barcode_default_show_savings",
                                );
                                O !== null && g(O === "true");
                              }
                            },
                            className:
                              "w-full h-[32px] appearance-none bg-slate-50 border border-gray-300 rounded-[5px] px-2.5 pr-7 rtl:pr-2.5 rtl:pl-7 text-[11px] font-bold text-slate-700 outline-none focus:border-[#FF6900] focus:bg-white transition-colors cursor-pointer",
                            children: [
                              jsx("option", {
                                value: "barcode",
                                children:
                                  t === "ar"
                                    ? "طباعه باركود"
                                    : "Barcode Printing",
                              }),
                              jsx("option", {
                                value: "price_tags",
                                children:
                                  t === "ar"
                                    ? "طباعه ملصقات الاسعار"
                                    : "Price Tags Printing",
                              }),
                              jsx("option", {
                                value: "clearance_tags",
                                children:
                                  t === "ar"
                                    ? "طباعه ملصقات تشطيب اسعار"
                                    : "Clearance Tags Printing",
                              }),
                            ],
                          }),
                          jsx(ChevronDown, {
                            className:
                              "absolute right-2 rtl:right-auto rtl:left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none",
                          }),
                        ],
                      }),
                    ],
                  }),
                }),
                jsxs("div", {
                  className: "space-y-3",
                  children: [
                    o === "clearance_tags"
                      ? jsxs("div", {
                          className:
                            "space-y-2.5 pt-1 border-b border-gray-100 pb-3",
                          children: [
                            jsxs("div", {
                              className: "space-y-1.5",
                              children: [
                                jsx("label", {
                                  className:
                                    "text-[11px] font-bold text-slate-700 block",
                                  children:
                                    t === "ar" ? "عنوان الملصق" : "Label Title",
                                }),
                                jsx("input", {
                                  type: "text",
                                  value: p,
                                  onChange: (A) => x(A.target.value),
                                  placeholder:
                                    t === "ar"
                                      ? "خصومـــات و عروض الصــــيف"
                                      : "Summer Offers & Discounts",
                                  className:
                                    "w-full h-[32px] px-2.5 text-xs font-bold text-slate-800 bg-slate-50 border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900] focus:bg-white transition-colors",
                                }),
                                jsx("p", {
                                  className:
                                    "text-[10px] text-slate-500 font-medium leading-relaxed",
                                  children:
                                    t === "ar"
                                      ? "اكتب عنوان مناسب للملصق ك عرض خاص او خصومات خاصه او خصووومات العيد"
                                      : "Enter a suitable title for the tag like special offer, special discounts, or holiday sales",
                                }),
                              ],
                            }),
                            jsx("div", {
                              className: "flex items-center gap-2 pt-0.5",
                              children: jsxs("label", {
                                className:
                                  "flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700",
                                children: [
                                  jsx("input", {
                                    type: "checkbox",
                                    checked: y,
                                    onChange: (A) => g(A.target.checked),
                                    className:
                                      "w-4 h-4 accent-[#FF6900] rounded cursor-pointer",
                                  }),
                                  jsx("span", {
                                    children:
                                      t === "ar" ? "توفير" : "Show Savings",
                                  }),
                                  jsx("span", {
                                    className:
                                      "text-[10.5px] text-slate-500 font-normal",
                                    children:
                                      t === "ar"
                                        ? "(عند التنشيط يظهر فرق السعر من اسفل الكارت)"
                                        : "(When activated, shows price difference at bottom of card)",
                                  }),
                                ],
                              }),
                            }),
                          ],
                        })
                      : o === "price_tags"
                        ? jsxs("div", {
                            className:
                              "space-y-1.5 pt-1 border-b border-gray-100 pb-3",
                            children: [
                              jsx("label", {
                                className:
                                  "text-[11px] font-bold text-slate-700 block",
                                children:
                                  t === "ar" ? "عنوان الملصق" : "Label Title",
                              }),
                              jsx("input", {
                                type: "text",
                                value: j,
                                onChange: (A) => u(A.target.value),
                                placeholder: "ماجى شوب",
                                className:
                                  "w-full h-[32px] px-2.5 text-xs font-bold text-slate-800 bg-slate-50 border border-gray-300 rounded-[5px] outline-none focus:border-[#FF6900] focus:bg-white transition-colors",
                              }),
                              jsx("p", {
                                className:
                                  "text-[10px] text-slate-500 font-medium leading-relaxed",
                                children:
                                  t === "ar"
                                    ? "اكتب عنوان مناسب لكارت السعر سواء اسم الفرع او المحل او اتركه فارغ"
                                    : "Enter a suitable title for the price card, such as branch or shop name, or leave blank",
                              }),
                            ],
                          })
                        : jsxs("div", {
                            className:
                              "space-y-3 pt-1 border-b border-gray-100 pb-3",
                            children: [
                              jsxs("label", {
                                className:
                                  "text-[11px] font-extrabold text-slate-800 flex items-center gap-1.5",
                                children: [
                                  jsx("span", {
                                    className:
                                      "w-1.5 h-3 bg-[#FF6900] rounded-xs inline-block",
                                  }),
                                  jsx("span", {
                                    children:
                                      t === "ar"
                                        ? "اطبع على الباركود :"
                                        : "Print On Barcode:",
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className: "space-y-2 pl-1 rtl:pl-0 rtl:pr-1",
                                children: [
                                  jsxs("label", {
                                    className:
                                      "flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 hover:text-slate-900 transition-colors",
                                    children: [
                                      jsx("input", {
                                        type: "checkbox",
                                        checked: w,
                                        onChange: (A) => {
                                          (k(A.target.checked),
                                            localStorage.setItem(
                                              "barcode_print_company_name",
                                              String(A.target.checked),
                                            ));
                                        },
                                        className:
                                          "w-4 h-4 accent-[#FF6900] rounded cursor-pointer",
                                      }),
                                      jsx("span", {
                                        children:
                                          t === "ar"
                                            ? "1- اسم المنشأة"
                                            : "1- Organization Name",
                                      }),
                                    ],
                                  }),
                                  jsxs("label", {
                                    className:
                                      "flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 hover:text-slate-900 transition-colors",
                                    children: [
                                      jsx("input", {
                                        type: "checkbox",
                                        checked: M,
                                        onChange: (A) => {
                                          (F(A.target.checked),
                                            localStorage.setItem(
                                              "barcode_print_branch_name",
                                              String(A.target.checked),
                                            ));
                                        },
                                        className:
                                          "w-4 h-4 accent-[#FF6900] rounded cursor-pointer",
                                      }),
                                      jsx("span", {
                                        children:
                                          t === "ar"
                                            ? "2- اسم الفرع"
                                            : "2- Branch Name",
                                      }),
                                    ],
                                  }),
                                  jsxs("label", {
                                    className:
                                      "flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 hover:text-slate-900 transition-colors",
                                    children: [
                                      jsx("input", {
                                        type: "checkbox",
                                        checked: c,
                                        onChange: (A) => {
                                          (T(A.target.checked),
                                            localStorage.setItem(
                                              "barcode_print_supplier_short_name",
                                              String(A.target.checked),
                                            ));
                                        },
                                        className:
                                          "w-4 h-4 accent-[#FF6900] rounded cursor-pointer",
                                      }),
                                      jsx("span", {
                                        children:
                                          t === "ar"
                                            ? "3- (فى نهايه اسم الصنف) الاسم المختصر للمورد"
                                            : "3- (At end of item name) Supplier Short Code",
                                      }),
                                    ],
                                  }),
                                  jsxs("label", {
                                    className:
                                      "flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 hover:text-slate-900 transition-colors",
                                    children: [
                                      jsx("input", {
                                        type: "checkbox",
                                        checked: se,
                                        onChange: (A) => {
                                          (B(A.target.checked),
                                            localStorage.setItem(
                                              "barcode_print_item_name",
                                              String(A.target.checked),
                                            ));
                                        },
                                        className:
                                          "w-4 h-4 accent-[#FF6900] rounded cursor-pointer",
                                      }),
                                      jsx("span", {
                                        children:
                                          t === "ar"
                                            ? "4- اسم الصنف"
                                            : "4- Item Name",
                                      }),
                                    ],
                                  }),
                                  jsxs("label", {
                                    className:
                                      "flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 hover:text-slate-900 transition-colors",
                                    children: [
                                      jsx("input", {
                                        type: "checkbox",
                                        checked: W,
                                        onChange: (A) => {
                                          (f(A.target.checked),
                                            localStorage.setItem(
                                              "barcode_print_item_model",
                                              String(A.target.checked),
                                            ));
                                        },
                                        className:
                                          "w-4 h-4 accent-[#FF6900] rounded cursor-pointer",
                                      }),
                                      jsx("span", {
                                        children:
                                          t === "ar"
                                            ? "5- موديل الصنف"
                                            : "5- Item Model",
                                      }),
                                    ],
                                  }),
                                  jsxs("label", {
                                    className:
                                      "flex items-center gap-2 cursor-pointer select-none text-xs font-bold text-slate-700 hover:text-slate-900 transition-colors",
                                    children: [
                                      jsx("input", {
                                        type: "checkbox",
                                        checked: Z,
                                        onChange: (A) => {
                                          (D(A.target.checked),
                                            localStorage.setItem(
                                              "barcode_print_item_barcode",
                                              String(A.target.checked),
                                            ));
                                        },
                                        className:
                                          "w-4 h-4 accent-[#FF6900] rounded cursor-pointer",
                                      }),
                                      jsx("span", {
                                        children:
                                          t === "ar"
                                            ? "6- باركود الصنف"
                                            : "6- Item Barcode",
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className:
                                  "space-y-1 pt-1.5 border-t border-gray-100",
                                children: [
                                  jsx("label", {
                                    className:
                                      "text-[11px] font-bold text-slate-700 block",
                                    children:
                                      t === "ar" ? "المحاذاة" : "Alignment",
                                  }),
                                  jsxs("div", {
                                    className: "relative",
                                    children: [
                                      jsxs("select", {
                                        value: fe,
                                        onChange: (A) => {
                                          const Ne = A.target.value;
                                          (V(Ne),
                                            localStorage.setItem(
                                              "barcode_print_alignment",
                                              Ne,
                                            ));
                                        },
                                        className:
                                          "w-full h-[32px] appearance-none bg-slate-50 border border-gray-300 rounded-[5px] px-2.5 pr-7 rtl:pr-2.5 rtl:pl-7 text-xs font-bold text-slate-700 outline-none focus:border-[#FF6900] focus:bg-white transition-colors cursor-pointer",
                                        children: [
                                          jsx("option", {
                                            value: "right",
                                            children:
                                              t === "ar" ? "يمين" : "Right",
                                          }),
                                          jsx("option", {
                                            value: "center",
                                            children:
                                              t === "ar" ? "وسط" : "Center",
                                          }),
                                          jsx("option", {
                                            value: "left",
                                            children:
                                              t === "ar" ? "يسار" : "Left",
                                          }),
                                        ],
                                      }),
                                      jsx(ChevronDown, {
                                        className:
                                          "absolute right-2 rtl:right-auto rtl:left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className: "space-y-1",
                                children: [
                                  jsx("label", {
                                    className:
                                      "text-[11px] font-bold text-slate-700 block",
                                    children:
                                      t === "ar" ? "حجم الخط" : "Font Size",
                                  }),
                                  jsxs("div", {
                                    className: "relative",
                                    children: [
                                      jsxs("select", {
                                        value: te,
                                        onChange: (A) => {
                                          const Ne = A.target.value;
                                          (ae(Ne),
                                            localStorage.setItem(
                                              "barcode_print_font_size",
                                              Ne,
                                            ));
                                        },
                                        className:
                                          "w-full h-[32px] appearance-none bg-slate-50 border border-gray-300 rounded-[5px] px-2.5 pr-7 rtl:pr-2.5 rtl:pl-7 text-xs font-bold text-slate-700 outline-none focus:border-[#FF6900] focus:bg-white transition-colors cursor-pointer",
                                        children: [
                                          jsx("option", {
                                            value: "regular",
                                            children:
                                              t === "ar" ? "عادى" : "Regular",
                                          }),
                                          jsx("option", {
                                            value: "small",
                                            children:
                                              t === "ar" ? "صغير" : "Small",
                                          }),
                                          jsx("option", {
                                            value: "large",
                                            children:
                                              t === "ar" ? "كبير" : "Large",
                                          }),
                                        ],
                                      }),
                                      jsx(ChevronDown, {
                                        className:
                                          "absolute right-2 rtl:right-auto rtl:left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none",
                                      }),
                                    ],
                                  }),
                                ],
                              }),
                            ],
                          }),
                    jsxs("div", {
                      className: "flex justify-between items-center text-xs",
                      children: [
                        jsx("span", {
                          className: "text-slate-500",
                          children:
                            t === "ar" ? "إجمالي الملصقات:" : "Total Labels:",
                        }),
                        jsx("span", {
                          className: "font-bold text-orange-600 text-sm",
                          children: b.reduce((A, Ne) => A + Ne.printQty, 0),
                        }),
                      ],
                    }),
                    jsxs("div", {
                      className: "flex justify-between items-center text-xs",
                      children: [
                        jsx("span", {
                          className: "text-slate-500",
                          children:
                            t === "ar" ? "المقاس المحدد:" : "Selected Size:",
                        }),
                        jsxs("span", {
                          className:
                            "font-bold text-slate-800 text-right rtl:text-left",
                          children: [
                            t === "ar"
                              ? $ == null
                                ? undefined
                                : $.nameAr
                              : $ == null
                                ? undefined
                                : $.nameEn,
                            _ &&
                              H.find((A) => A.id === _) &&
                              jsx("span", {
                                className: "text-[11px] text-orange-600 block",
                                children:
                                  t === "ar"
                                    ? (pe = H.find((A) => A.id === _)) == null
                                      ? undefined
                                      : pe.nameAr
                                    : (L = H.find((A) => A.id === _)) == null
                                      ? undefined
                                      : L.nameEn,
                              }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                jsxs("button", {
                  onClick: () => I(true),
                  disabled: b.length === 0,
                  className:
                    "w-full bg-[#FF6900] text-white font-bold h-[38px] rounded-[5px] shadow-sm hover:bg-[#e55e00] transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 cursor-pointer text-xs",
                  children: [
                    jsx(Printer, { className: "w-4 h-4" }),
                    jsx("span", { children: de.print }),
                  ],
                }),
              ],
            }),
          }),
          jsx("div", {
            className: "w-full flex-1 min-w-0 order-2 space-y-4",
            children: jsxs("div", {
              className:
                "bg-white p-4 sm:p-5 rounded-[8px] border border-gray-300 shadow-sm space-y-4",
              children: [
                jsxs("div", {
                  className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
                  children: [
                    jsxs("div", {
                      onClick: () => {
                        const A = q === "current" ? "none" : "current";
                        (Y(A),
                          A === "current" &&
                            he((Ne) =>
                              Ne.map((Ae) => ({ ...Ae, printQty: be(Ae) })),
                            ));
                      },
                      className: cn(
                        "w-full h-[32px] flex items-center px-3 gap-2.5 rounded-[5px] border transition-all cursor-pointer select-none",
                        q === "current"
                          ? "border-orange-500 bg-orange-50/60"
                          : "border-gray-200 bg-slate-50 hover:border-gray-300",
                      ),
                      children: [
                        jsx("div", {
                          className: cn(
                            "w-4 h-4 rounded-[3px] flex items-center justify-center border transition-all shrink-0",
                            q === "current"
                              ? "bg-orange-500 border-orange-500 text-white"
                              : "border-gray-300 bg-white",
                          ),
                          children:
                            q === "current" &&
                            jsx(Check, { size: 12, strokeWidth: 3 }),
                        }),
                        jsx("span", {
                          className: cn(
                            "text-xs font-bold truncate",
                            q === "current"
                              ? "text-orange-700"
                              : "text-slate-600",
                          ),
                          children:
                            t === "ar"
                              ? "توليد ملصقات برصيد الفرع الحالى فقط"
                              : "Generate labels for current branch balance only",
                        }),
                      ],
                    }),
                    jsxs("div", {
                      onClick: () => {
                        const A = q === "all" ? "none" : "all";
                        (Y(A),
                          A === "all" &&
                            he((Ne) =>
                              Ne.map((Ae) => ({ ...Ae, printQty: X(Ae) })),
                            ));
                      },
                      className: cn(
                        "w-full h-[32px] flex items-center px-3 gap-2.5 rounded-[5px] border transition-all cursor-pointer select-none",
                        q === "all"
                          ? "border-orange-500 bg-orange-50/60"
                          : "border-gray-200 bg-slate-50 hover:border-gray-300",
                      ),
                      children: [
                        jsx("div", {
                          className: cn(
                            "w-4 h-4 rounded-[3px] flex items-center justify-center border transition-all shrink-0",
                            q === "all"
                              ? "bg-orange-500 border-orange-500 text-white"
                              : "border-gray-300 bg-white",
                          ),
                          children:
                            q === "all" &&
                            jsx(Check, { size: 12, strokeWidth: 3 }),
                        }),
                        jsx("span", {
                          className: cn(
                            "text-xs font-bold truncate",
                            q === "all" ? "text-orange-700" : "text-slate-600",
                          ),
                          children:
                            t === "ar"
                              ? "توليد ملصقات بالرصيد الكلى بجميع الفروع"
                              : "Generate labels for total balance in all branches",
                        }),
                      ],
                    }),
                  ],
                }),
                jsxs("div", {
                  className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
                  children: [
                    jsxs("div", {
                      className: "space-y-1",
                      children: [
                        jsxs("label", {
                          className:
                            "text-xs font-bold text-slate-500 flex items-center gap-1.5",
                          children: [
                            jsx(Maximize2, {
                              className: "w-3 h-3 text-orange-500",
                            }),
                            jsx("span", { children: de.size }),
                          ],
                        }),
                        jsxs("div", {
                          className: "relative",
                          children: [
                            jsx("select", {
                              value: r,
                              onChange: (A) => P(A.target.value),
                              className:
                                "w-full h-[32px] appearance-none bg-slate-50 border border-gray-300 rounded-[5px] px-3 pr-8 rtl:pr-3 rtl:pl-8 text-xs font-bold text-slate-700 outline-none focus:border-[#FF6900] focus:bg-white transition-colors cursor-pointer",
                              children: z.map((A) =>
                                jsx(
                                  "option",
                                  {
                                    value: A.id,
                                    children: t === "ar" ? A.nameAr : A.nameEn,
                                  },
                                  A.id,
                                ),
                              ),
                            }),
                            jsx(ChevronDown, {
                              className:
                                "absolute right-2.5 rtl:right-auto rtl:left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none",
                            }),
                          ],
                        }),
                      ],
                    }),
                    jsxs("div", {
                      className: "space-y-1",
                      children: [
                        jsxs("label", {
                          className:
                            "text-xs font-bold text-slate-500 flex items-center gap-1.5",
                          children: [
                            jsx(Tag, { className: "w-3 h-3 text-orange-500" }),
                            jsx("span", {
                              children:
                                t === "ar" ? "نوع الملصقات" : "Label Type",
                            }),
                          ],
                        }),
                        jsxs("div", {
                          className: "relative",
                          children: [
                            jsx("select", {
                              value: _,
                              onChange: (A) => {
                                (oe(A.target.value),
                                  localStorage.setItem(
                                    "barcode_print_label_type",
                                    A.target.value,
                                  ));
                              },
                              className:
                                "w-full h-[32px] appearance-none bg-slate-50 border border-gray-300 rounded-[5px] px-3 pr-8 rtl:pr-3 rtl:pl-8 text-xs font-bold text-slate-700 outline-none focus:border-[#FF6900] focus:bg-white transition-colors cursor-pointer",
                              children: H.map((A) =>
                                jsx(
                                  "option",
                                  {
                                    value: A.id,
                                    children: t === "ar" ? A.nameAr : A.nameEn,
                                  },
                                  A.id,
                                ),
                              ),
                            }),
                            jsx(ChevronDown, {
                              className:
                                "absolute right-2.5 rtl:right-auto rtl:left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none",
                            }),
                          ],
                        }),
                      ],
                    }),
                  ],
                }),
                jsxs("div", {
                  className: "w-full space-y-1 relative",
                  children: [
                    jsxs("label", {
                      className:
                        "text-xs font-bold text-slate-500 flex items-center gap-1.5",
                      children: [
                        jsx(Search, { className: "w-3 h-3 text-orange-500" }),
                        jsx("span", {
                          children:
                            t === "ar"
                              ? "إضافة صنف للقائمة"
                              : "Add item to list",
                        }),
                      ],
                    }),
                    jsxs("div", {
                      className: "relative",
                      children: [
                        jsx("input", {
                          type: "text",
                          value: ne,
                          onChange: (A) => le(A.target.value),
                          placeholder: de.searchPlaceholder,
                          className:
                            "w-full h-[32px] bg-slate-50 border border-gray-300 rounded-[5px] px-3 pr-8 rtl:pr-8 rtl:pl-8 text-xs font-medium text-slate-700 outline-none focus:border-[#FF6900] focus:bg-white transition-colors",
                        }),
                        jsx(Search, {
                          className:
                            "absolute right-2.5 rtl:right-auto rtl:left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none",
                        }),
                        ne &&
                          jsx("button", {
                            onClick: () => le(""),
                            className:
                              "absolute right-7 rtl:right-auto rtl:left-7 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600",
                            children: jsx(XIcon, { size: 12 }),
                          }),
                        ne &&
                          jsx("div", {
                            className:
                              "absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-[8px] shadow-lg z-50 overflow-hidden max-h-60 overflow-y-auto",
                            children:
                              U.length > 0
                                ? U.map((A) =>
                                    jsxs(
                                      "button",
                                      {
                                        onClick: () => K(A),
                                        className:
                                          "w-full flex items-center justify-between px-3 py-2 hover:bg-slate-50 transition-colors text-left rtl:text-right border-b border-gray-100 last:border-0 cursor-pointer",
                                        children: [
                                          jsxs("div", {
                                            className: "flex flex-col",
                                            children: [
                                              jsx("span", {
                                                className:
                                                  "text-xs font-bold text-slate-800",
                                                children: A.name,
                                              }),
                                              jsx("span", {
                                                className:
                                                  "text-[10px] text-slate-400 font-mono",
                                                children: A.code,
                                              }),
                                            ],
                                          }),
                                          jsxs("span", {
                                            className:
                                              "text-[10px] font-bold bg-orange-100 text-orange-600 px-2 py-0.5 rounded-[4px]",
                                            children: [
                                              q === "all" ? X(A) : be(A),
                                              " ",
                                              t === "ar" ? "قطعة" : "pcs",
                                            ],
                                          }),
                                        ],
                                      },
                                      A.id,
                                    ),
                                  )
                                : jsx("div", {
                                    className:
                                      "px-4 py-3 text-xs text-slate-400 italic",
                                    children:
                                      t === "ar"
                                        ? "لا توجد نتائج"
                                        : "No results found",
                                  }),
                          }),
                      ],
                    }),
                  ],
                }),
                jsx("div", {
                  className:
                    "overflow-x-auto rounded-[8px] border border-gray-300",
                  children: jsxs("table", {
                    className: "w-full text-left rtl:text-right text-xs",
                    children: [
                      jsxs("colgroup", {
                        children: [
                          jsx("col", { className: "w-[140px]" }),
                          jsx("col", { className: "w-[200px]" }),
                          jsx("col", { className: "w-[110px]" }),
                          jsx("col", { className: "w-[110px]" }),
                          jsx("col", { className: "w-[90px]" }),
                          jsx("col", { className: "w-[120px]" }),
                          jsx("col", { className: "w-[60px]" }),
                        ],
                      }),
                      jsx("thead", {
                        className:
                          "bg-slate-50 text-slate-600 font-bold border-b border-gray-300 h-[38px]",
                        children: jsxs("tr", {
                          children: [
                            jsx("th", {
                              className:
                                "py-2 px-3 font-extrabold whitespace-nowrap",
                              children:
                                t === "ar" ? "باركود الصنف" : "Item Barcode",
                            }),
                            jsx("th", {
                              className:
                                "py-2 px-3 font-extrabold max-w-[200px] truncate whitespace-nowrap",
                              children: de.name,
                            }),
                            jsx("th", {
                              className:
                                "py-2 px-3 text-center font-extrabold whitespace-nowrap",
                              children: t === "ar" ? "سعر البيع" : "Sell Price",
                            }),
                            jsx("th", {
                              className:
                                "py-2 px-3 text-center font-extrabold text-orange-600 whitespace-nowrap",
                              children:
                                t === "ar" ? "سعر العرض" : "Offer Price",
                            }),
                            jsx("th", {
                              className:
                                "py-2 px-3 text-center font-extrabold whitespace-nowrap",
                              children: de.stock,
                            }),
                            jsx("th", {
                              className:
                                "py-2 px-3 text-center font-extrabold whitespace-nowrap",
                              children: de.printQty,
                            }),
                            jsx("th", {
                              className:
                                "py-2 px-3 text-center font-extrabold w-[60px]",
                              children: jsx("div", {
                                className: "flex items-center justify-center",
                                children: jsx(Settings, {
                                  className:
                                    "w-4 h-4 text-slate-500 hover:text-slate-700 transition-colors",
                                }),
                              }),
                            }),
                          ],
                        }),
                      }),
                      jsx("tbody", {
                        className: "divide-y divide-gray-200",
                        children:
                          b.length > 0
                            ? b.map((A) => {
                                const Ne = Number(A.sellPrice || 0);
                                return (
                                  Number(
                                    A.offerPrice !== undefined
                                      ? A.offerPrice
                                      : Ne * 0.7,
                                  ),
                                  jsxs(
                                    "tr",
                                    {
                                      className:
                                        "hover:bg-slate-50/70 transition-colors group h-[40px]",
                                      children: [
                                        jsx("td", {
                                          className:
                                            "py-2 px-3 font-mono font-bold text-slate-600 whitespace-nowrap",
                                          children:
                                            A.barcode || A.code || A.model,
                                        }),
                                        jsx("td", {
                                          className:
                                            "py-2 px-3 font-bold text-slate-800 max-w-[200px] truncate",
                                          title: A.name,
                                          children: A.name,
                                        }),
                                        jsx("td", {
                                          className: "py-2 px-3 text-center",
                                          children: jsx("input", {
                                            type: "number",
                                            step: "0.01",
                                            value: A.sellPrice ?? "",
                                            onChange: (Ae) => {
                                              const O =
                                                parseFloat(Ae.target.value) ||
                                                0;
                                              he((ie) =>
                                                ie.map((Me) =>
                                                  Me.id === A.id
                                                    ? { ...Me, sellPrice: O }
                                                    : Me,
                                                ),
                                              );
                                            },
                                            className:
                                              "w-16 text-center bg-transparent border-b border-gray-300 focus:border-[#FF6900] outline-none font-bold text-slate-800 text-xs py-0.5",
                                          }),
                                        }),
                                        jsx("td", {
                                          className: "py-2 px-3 text-center",
                                          children: jsx("input", {
                                            type: "number",
                                            step: "0.01",
                                            value:
                                              A.offerPrice !== undefined
                                                ? A.offerPrice
                                                : Ne > 0
                                                  ? (Ne * 0.7).toFixed(2)
                                                  : "",
                                            onChange: (Ae) => {
                                              const O =
                                                parseFloat(Ae.target.value) ||
                                                0;
                                              he((ie) =>
                                                ie.map((Me) =>
                                                  Me.id === A.id
                                                    ? { ...Me, offerPrice: O }
                                                    : Me,
                                                ),
                                              );
                                            },
                                            className:
                                              "w-16 text-center bg-orange-50/80 border-b border-orange-300 focus:border-[#FF6900] outline-none font-black text-orange-700 text-xs py-0.5 rounded-[2px]",
                                          }),
                                        }),
                                        jsx("td", {
                                          className: "py-2 px-3 text-center",
                                          children: jsx("span", {
                                            className:
                                              "text-slate-600 font-mono font-bold",
                                            children:
                                              q === "all" ? X(A) : be(A),
                                          }),
                                        }),
                                        jsx("td", {
                                          className: "py-2 px-3 text-center",
                                          children: jsxs("div", {
                                            className:
                                              "flex items-center justify-center gap-1.5",
                                            children: [
                                              jsx("button", {
                                                onClick: () =>
                                                  Pe(A.id, A.printQty - 1),
                                                className:
                                                  "w-5 h-5 rounded-[4px] bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 transition-colors cursor-pointer text-xs font-bold",
                                                children: "-",
                                              }),
                                              jsx("input", {
                                                type: "number",
                                                value: A.printQty,
                                                onChange: (Ae) =>
                                                  Pe(
                                                    A.id,
                                                    parseInt(Ae.target.value) ||
                                                      0,
                                                  ),
                                                className:
                                                  "w-12 text-center bg-transparent border-b border-gray-300 outline-none font-bold text-slate-800 text-xs py-0.5",
                                              }),
                                              jsx("button", {
                                                onClick: () =>
                                                  Pe(A.id, A.printQty + 1),
                                                className:
                                                  "w-5 h-5 rounded-[4px] bg-orange-100 text-orange-600 flex items-center justify-center hover:bg-orange-200 transition-colors cursor-pointer text-xs font-bold",
                                                children: "+",
                                              }),
                                            ],
                                          }),
                                        }),
                                        jsx("td", {
                                          className: "py-2 px-3 text-center",
                                          children: jsx("button", {
                                            onClick: () => G(A.id),
                                            className:
                                              "p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-[4px] transition-all cursor-pointer",
                                            title:
                                              t === "ar" ? "حذف" : "Delete",
                                            children: jsx(Trash2, {
                                              className: "w-3.5 h-3.5",
                                            }),
                                          }),
                                        }),
                                      ],
                                    },
                                    A.id,
                                  )
                                );
                              })
                            : jsx("tr", {
                                children: jsx("td", {
                                  colSpan: 7,
                                  className:
                                    "py-12 text-center text-slate-400 italic",
                                  children: jsxs("div", {
                                    className:
                                      "flex flex-col items-center gap-2",
                                    children: [
                                      jsx(Barcode, {
                                        className: "w-8 h-8 opacity-20",
                                      }),
                                      t === "ar"
                                        ? "القائمة فارغة، أضف أصنافاً للبدء"
                                        : "List is empty, add items to start",
                                    ],
                                  }),
                                }),
                              }),
                      }),
                    ],
                  }),
                }),
              ],
            }),
          }),
        ],
      }),
      jsx(BarcodeDocsPickerModal, {
        isOpen: v,
        onClose: () => S(false),
        onInsertDocuments: me,
        lang: t,
      }),
      jsx(AnimatePresence, {
        children:
          E &&
          jsxs("div", {
            className:
              "fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4",
            children: [
              jsx(motion.div, {
                initial: { opacity: 0 },
                animate: { opacity: 1 },
                exit: { opacity: 0 },
                onClick: () => I(false),
                className: "absolute inset-0 bg-slate-900/50 backdrop-blur-xs",
              }),
              jsxs(motion.div, {
                initial: { opacity: 0, scale: 0.95, y: 15 },
                animate: { opacity: 1, scale: 1, y: 0 },
                exit: { opacity: 0, scale: 0.95, y: 15 },
                className:
                  "relative bg-white w-full max-w-4xl max-h-[90vh] rounded-xl shadow-2xl flex flex-col overflow-hidden border border-gray-300",
                children: [
                  jsxs("div", {
                    className:
                      "bg-[#FF6900] h-[48px] sm:h-[56px] px-4 flex justify-between items-center flex-shrink-0 text-white rounded-t-[12px]",
                    children: [
                      jsxs("div", {
                        className: "flex items-center gap-2.5",
                        children: [
                          jsx("div", {
                            className: "p-1.5 bg-white/20 rounded-lg",
                            children: jsx(Printer, {
                              className: "w-5 h-5 text-white",
                            }),
                          }),
                          jsx("h3", {
                            className:
                              "text-sm sm:text-base font-black text-white",
                            children: de.preview,
                          }),
                        ],
                      }),
                      jsx("button", {
                        onClick: () => I(false),
                        className:
                          "p-1.5 hover:bg-white/20 rounded-lg transition-all cursor-pointer",
                        children: jsx(XIcon, { className: "w-5 h-5" }),
                      }),
                    ],
                  }),
                  jsxs("div", {
                    className:
                      "flex-1 overflow-hidden flex flex-col lg:flex-row",
                    children: [
                      jsxs("div", {
                        className:
                          "w-full lg:w-72 border-r rtl:border-r-0 rtl:border-l border-gray-300 p-6 space-y-6 overflow-y-auto bg-slate-50/30",
                        children: [
                          jsxs("div", {
                            className: "space-y-4",
                            children: [
                              jsxs("div", {
                                className: "space-y-2",
                                children: [
                                  jsx("label", {
                                    className:
                                      "text-xs font-black text-slate-500",
                                    children: de.row,
                                  }),
                                  jsx("input", {
                                    type: "number",
                                    min: 1,
                                    value: re,
                                    onChange: (A) =>
                                      xe(parseInt(A.target.value) || 1),
                                    className:
                                      "w-full bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-orange-500 shadow-sm",
                                  }),
                                ],
                              }),
                              jsxs("div", {
                                className: "space-y-2",
                                children: [
                                  jsx("label", {
                                    className:
                                      "text-xs font-black text-slate-500",
                                    children: de.col,
                                  }),
                                  jsx("input", {
                                    type: "number",
                                    min: 1,
                                    value: C,
                                    onChange: (A) =>
                                      N(parseInt(A.target.value) || 1),
                                    className:
                                      "w-full bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-sm font-bold outline-none focus:border-orange-500 shadow-sm",
                                  }),
                                ],
                              }),
                            ],
                          }),
                          jsx("div", {
                            className: "pt-6 border-t border-black space-y-4",
                            children: jsxs("div", {
                              className:
                                "bg-orange-50 rounded-2xl p-4 border border-orange-100",
                              children: [
                                jsx("p", {
                                  className:
                                    "text-[10px] text-orange-600 font-bold mb-1 uppercase tracking-wider",
                                  children:
                                    t === "ar" ? "نصيحة الطباعة" : "Print Tip",
                                }),
                                jsx("p", {
                                  className:
                                    "text-[11px] text-slate-600 leading-relaxed",
                                  children:
                                    t === "ar"
                                      ? "تأكد من معايرة طابعتك جيداً واختيار مقاس الورق الصحيح في إعدادات نظام التشغيل."
                                      : "Ensure your printer is properly calibrated and the correct paper size is selected in system settings.",
                                }),
                              ],
                            }),
                          }),
                        ],
                      }),
                      jsx("div", {
                        className:
                          "flex-1 bg-slate-200/60 p-4 sm:p-8 overflow-y-auto flex justify-center",
                        children: jsxs("div", {
                          className:
                            "bg-white shadow-2xl w-full max-w-[210mm] min-h-[297mm] p-6 sm:p-8 relative overflow-hidden flex flex-col justify-start",
                          children: [
                            jsxs("div", {
                              className:
                                "flex justify-between items-center border-b border-gray-200 pb-3 mb-6",
                              children: [
                                jsxs("div", {
                                  children: [
                                    jsx("h4", {
                                      className:
                                        "text-base sm:text-lg font-black text-slate-800 tracking-tight",
                                      children:
                                        o === "clearance_tags"
                                          ? p || "خصومـــات و عروض الصــــيف"
                                          : o === "price_tags"
                                            ? j ||
                                              (t === "ar"
                                                ? "ملصقات الأسعار"
                                                : "Price Labels")
                                            : de.title,
                                    }),
                                    jsxs("p", {
                                      className:
                                        "text-[11px] text-slate-400 font-mono",
                                      children: [
                                        t === "ar"
                                          ? $ == null
                                            ? undefined
                                            : $.nameAr
                                          : $ == null
                                            ? undefined
                                            : $.nameEn,
                                        " • ",
                                        (() => {
                                          const A = H.find((Ne) => Ne.id === _);
                                          return t === "ar"
                                            ? A == null
                                              ? undefined
                                              : A.nameAr
                                            : A == null
                                              ? undefined
                                              : A.nameEn;
                                        })(),
                                      ],
                                    }),
                                  ],
                                }),
                                jsx("div", {
                                  className:
                                    "text-right rtl:text-left flex items-center gap-2",
                                  children: jsx("span", {
                                    className:
                                      "text-xs font-bold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-[4px] border border-orange-200",
                                    children:
                                      o === "barcode"
                                        ? t === "ar"
                                          ? `إجمالي الملصقات: ${b.reduce((A, Ne) => A + (Number(Ne.printQty) || 0), 0)} ملصق`
                                          : `Total Labels: ${b.reduce((A, Ne) => A + (Number(Ne.printQty) || 0), 0)}`
                                        : r === "price_a6_paper" ||
                                            r === "clearance_a6_paper"
                                          ? t === "ar"
                                            ? "4 كروت في الصفحة"
                                            : "4 Cards / Page"
                                          : r === "price_a5_paper" ||
                                              r === "clearance_a5_paper"
                                            ? t === "ar"
                                              ? "2 كارت في الصفحة"
                                              : "2 Cards / Page"
                                            : r === "price_a4_paper" ||
                                                r === "clearance_a4_paper"
                                              ? t === "ar"
                                                ? "1 كارت في الصفحة"
                                                : "1 Card / Page"
                                              : t === "ar"
                                                ? "ملصقات أسعار"
                                                : "Price Labels",
                                  }),
                                }),
                              ],
                            }),
                            o === "clearance_tags"
                              ? jsx("div", {
                                  className: cn(
                                    "grid gap-6 w-full",
                                    r === "clearance_a6_paper"
                                      ? "grid-cols-2"
                                      : r === "clearance_a5_paper"
                                        ? "grid-cols-1 md:grid-cols-2"
                                        : "grid-cols-1",
                                  ),
                                  children: b
                                    .flatMap((A) =>
                                      Array.from(
                                        {
                                          length: Math.max(
                                            1,
                                            Number(A.printQty) || 1,
                                          ),
                                        },
                                        () => A,
                                      ),
                                    )
                                    .map((A, Ne) => {
                                      const Ae = Number(A.sellPrice || 980.55),
                                        O = Number(
                                          A.offerPrice !== undefined
                                            ? A.offerPrice
                                            : 650.9,
                                        ),
                                        ie = Math.max(0, Ae - O),
                                        Me = Math.floor(Ae),
                                        we = (Ae % 1).toFixed(2).substring(2),
                                        Q = Math.floor(O),
                                        J = (O % 1).toFixed(2).substring(2),
                                        ve = Math.floor(ie),
                                        We = (ie % 1).toFixed(2).substring(2);
                                      return jsxs(
                                        "div",
                                        {
                                          className: cn(
                                            "border-[2.5px] border-black bg-white flex flex-col justify-between font-sans text-black relative select-none",
                                            r === "a6"
                                              ? "h-[390px] p-3"
                                              : r === "a5"
                                                ? "h-[540px] p-5"
                                                : "h-[850px] p-8",
                                          ),
                                          children: [
                                            jsx("div", {
                                              className:
                                                "text-center pt-1 pb-2 border-b-[1.5px] border-black",
                                              children: jsx("h1", {
                                                className: cn(
                                                  "font-black tracking-widest text-black whitespace-pre-wrap leading-tight",
                                                  r === "a6"
                                                    ? "text-lg"
                                                    : r === "a5"
                                                      ? "text-2xl"
                                                      : "text-4xl",
                                                ),
                                                children:
                                                  p ||
                                                  "خصومـــات و عروض الصــــيف",
                                              }),
                                            }),
                                            jsxs("div", {
                                              className:
                                                "grid grid-cols-4 border-b-[1.5px] border-black divide-x rtl:divide-x-reverse divide-black py-1.5 my-1 items-center",
                                              children: [
                                                jsx("div", {
                                                  className:
                                                    "col-span-3 px-2 text-right rtl:text-right font-black truncate leading-snug",
                                                  children: jsx("span", {
                                                    className:
                                                      r === "a6"
                                                        ? "text-xs"
                                                        : r === "a5"
                                                          ? "text-sm"
                                                          : "text-base",
                                                    children:
                                                      A.name ||
                                                      A.nameAr ||
                                                      " شيفون بشريط جلد على الكم فينيارد",
                                                  }),
                                                }),
                                                jsx("div", {
                                                  className:
                                                    "col-span-1 px-1 text-center font-black text-black",
                                                  children: jsx("span", {
                                                    className:
                                                      r === "a6"
                                                        ? "text-xs"
                                                        : r === "a5"
                                                          ? "text-sm"
                                                          : "text-base",
                                                    children:
                                                      A.code ||
                                                      A.model ||
                                                      "335",
                                                  }),
                                                }),
                                              ],
                                            }),
                                            jsxs("div", {
                                              className:
                                                "flex-1 flex flex-col justify-around py-2",
                                              children: [
                                                jsx("div", {
                                                  className:
                                                    "relative flex justify-center items-center py-2",
                                                  children: jsxs("div", {
                                                    className:
                                                      "relative inline-flex items-baseline justify-center",
                                                    children: [
                                                      jsx("span", {
                                                        className: cn(
                                                          "font-black tracking-tighter text-black",
                                                          r === "a6"
                                                            ? "text-4xl"
                                                            : r === "a5"
                                                              ? "text-6xl"
                                                              : "text-8xl",
                                                        ),
                                                        children: Me,
                                                      }),
                                                      jsxs("span", {
                                                        className: cn(
                                                          "font-black text-black ml-0.5",
                                                          r === "a6"
                                                            ? "text-xl"
                                                            : r === "a5"
                                                              ? "text-3xl"
                                                              : "text-4xl",
                                                        ),
                                                        children: [".", we],
                                                      }),
                                                      jsx("span", {
                                                        className:
                                                          "text-[10px] font-black text-black ml-1 uppercase",
                                                        children: "LE",
                                                      }),
                                                      jsxs("svg", {
                                                        className:
                                                          "absolute inset-0 w-full h-full pointer-events-none stroke-black",
                                                        viewBox: "0 0 100 100",
                                                        preserveAspectRatio:
                                                          "none",
                                                        children: [
                                                          jsx("line", {
                                                            x1: "5",
                                                            y1: "95",
                                                            x2: "95",
                                                            y2: "5",
                                                            strokeWidth: "4",
                                                          }),
                                                          jsx("line", {
                                                            x1: "5",
                                                            y1: "5",
                                                            x2: "95",
                                                            y2: "95",
                                                            strokeWidth: "4",
                                                          }),
                                                        ],
                                                      }),
                                                    ],
                                                  }),
                                                }),
                                                jsx("div", {
                                                  className:
                                                    "flex justify-center items-center py-1",
                                                  children: jsxs("div", {
                                                    className:
                                                      "inline-flex items-baseline justify-center",
                                                    children: [
                                                      jsx("span", {
                                                        className: cn(
                                                          "font-black tracking-tighter text-black",
                                                          r === "a6"
                                                            ? "text-5xl"
                                                            : r === "a5"
                                                              ? "text-7xl"
                                                              : "text-9xl",
                                                        ),
                                                        children: Q,
                                                      }),
                                                      jsxs("span", {
                                                        className: cn(
                                                          "font-black text-black ml-0.5",
                                                          r === "a6"
                                                            ? "text-2xl"
                                                            : r === "a5"
                                                              ? "text-4xl"
                                                              : "text-5xl",
                                                        ),
                                                        children: [".", J],
                                                      }),
                                                      jsx("span", {
                                                        className:
                                                          "text-[11px] font-black text-black ml-1 uppercase",
                                                        children: "LE",
                                                      }),
                                                    ],
                                                  }),
                                                }),
                                              ],
                                            }),
                                            y &&
                                              jsxs("div", {
                                                className:
                                                  "border-t-[1.5px] border-black pt-1.5 grid grid-cols-2 divide-x rtl:divide-x-reverse divide-black items-center",
                                                children: [
                                                  jsx("div", {
                                                    className:
                                                      "text-center font-black text-black",
                                                    children: jsx("span", {
                                                      className:
                                                        r === "a6"
                                                          ? "text-sm"
                                                          : "text-base",
                                                      children: "توفـــــير",
                                                    }),
                                                  }),
                                                  jsx("div", {
                                                    className:
                                                      "text-center font-black text-black",
                                                    children: jsxs("div", {
                                                      className:
                                                        "inline-flex items-baseline",
                                                      children: [
                                                        jsx("span", {
                                                          className:
                                                            r === "a6"
                                                              ? "text-base"
                                                              : "text-lg",
                                                          children: ve,
                                                        }),
                                                        jsxs("span", {
                                                          className:
                                                            "text-[10px] font-black",
                                                          children: [".", We],
                                                        }),
                                                        jsx("span", {
                                                          className:
                                                            "text-[9px] font-black ml-1",
                                                          children: "LE",
                                                        }),
                                                      ],
                                                    }),
                                                  }),
                                                ],
                                              }),
                                          ],
                                        },
                                        Ne,
                                      );
                                    }),
                                })
                              : o === "price_tags"
                                ? jsx("div", {
                                    className: cn(
                                      "grid gap-6 w-full",
                                      r === "price_a6_paper"
                                        ? "grid-cols-2"
                                        : r === "price_a5_paper"
                                          ? "grid-cols-1 md:grid-cols-2"
                                          : "grid-cols-1",
                                    ),
                                    children: b
                                      .flatMap((A) =>
                                        Array.from(
                                          {
                                            length: Math.max(
                                              1,
                                              Number(A.printQty) || 1,
                                            ),
                                          },
                                          () => A,
                                        ),
                                      )
                                      .map((A, Ne) => {
                                        const Ae = Number(A.sellPrice || 100),
                                          O = Math.floor(Ae),
                                          ie = (Ae % 1).toFixed(2).substring(2);
                                        return jsxs(
                                          "div",
                                          {
                                            className: cn(
                                              "border-[2.5px] border-black bg-white flex flex-col justify-between font-sans text-black relative select-none",
                                              r === "price_a6_paper"
                                                ? "h-[390px] p-4"
                                                : r === "price_a5_paper"
                                                  ? "h-[540px] p-6"
                                                  : "h-[850px] p-8",
                                            ),
                                            children: [
                                              j
                                                ? jsx("div", {
                                                    className:
                                                      "text-center pt-1 pb-2 border-b-[1.5px] border-black",
                                                    children: jsx("h1", {
                                                      className: cn(
                                                        "font-black tracking-widest text-black truncate",
                                                        r === "price_a6_paper"
                                                          ? "text-lg"
                                                          : "text-2xl",
                                                      ),
                                                      children: j,
                                                    }),
                                                  })
                                                : null,
                                              jsxs("div", {
                                                className:
                                                  "grid grid-cols-4 border-b-[1.5px] border-black divide-x rtl:divide-x-reverse divide-black py-2 my-2 items-center",
                                                children: [
                                                  jsx("div", {
                                                    className:
                                                      "col-span-3 px-2 text-right rtl:text-right font-black truncate leading-snug",
                                                    children: jsx("span", {
                                                      className:
                                                        r === "price_a6_paper"
                                                          ? "text-xs"
                                                          : r ===
                                                              "price_a5_paper"
                                                            ? "text-sm"
                                                            : "text-base",
                                                      children:
                                                        A.name || A.nameAr,
                                                    }),
                                                  }),
                                                  jsx("div", {
                                                    className:
                                                      "col-span-1 px-1 text-center font-black text-black",
                                                    children: jsx("span", {
                                                      className:
                                                        r === "price_a6_paper"
                                                          ? "text-xs"
                                                          : r ===
                                                              "price_a5_paper"
                                                            ? "text-sm"
                                                            : "text-base",
                                                      children:
                                                        A.code ||
                                                        A.model ||
                                                        "335",
                                                    }),
                                                  }),
                                                ],
                                              }),
                                              jsx("div", {
                                                className:
                                                  "flex-1 flex flex-col justify-center items-center py-4",
                                                children: jsxs("div", {
                                                  className:
                                                    "inline-flex items-baseline justify-center",
                                                  children: [
                                                    jsx("span", {
                                                      className: cn(
                                                        "font-black tracking-tighter text-black",
                                                        r === "price_a6_paper"
                                                          ? "text-6xl"
                                                          : r ===
                                                              "price_a5_paper"
                                                            ? "text-8xl"
                                                            : "text-9xl",
                                                      ),
                                                      children: O,
                                                    }),
                                                    jsxs("span", {
                                                      className: cn(
                                                        "font-black text-black ml-0.5",
                                                        r === "price_a6_paper"
                                                          ? "text-3xl"
                                                          : r ===
                                                              "price_a5_paper"
                                                            ? "text-5xl"
                                                            : "text-6xl",
                                                      ),
                                                      children: [".", ie],
                                                    }),
                                                    jsx("span", {
                                                      className:
                                                        "text-xs font-black text-black ml-1 uppercase",
                                                      children: "LE",
                                                    }),
                                                  ],
                                                }),
                                              }),
                                              jsxs("div", {
                                                className:
                                                  "border-t-[1.5px] border-black pt-2 flex flex-col items-center",
                                                children: [
                                                  jsx("div", {
                                                    className:
                                                      "w-48 h-10 flex items-center justify-center",
                                                    children: jsx(Barcode, {
                                                      className: "w-full h-8",
                                                    }),
                                                  }),
                                                  jsx("span", {
                                                    className:
                                                      "font-mono text-[10px] font-bold text-black tracking-wider",
                                                    children:
                                                      A.barcode ||
                                                      "62210033501",
                                                  }),
                                                ],
                                              }),
                                            ],
                                          },
                                          Ne,
                                        );
                                      }),
                                  })
                                : jsx("div", {
                                    className:
                                      "grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4",
                                    children: b
                                      .flatMap((A) =>
                                        Array.from(
                                          {
                                            length: Math.max(
                                              1,
                                              Number(A.printQty) || 1,
                                            ),
                                          },
                                          () => A,
                                        ),
                                      )
                                      .map((A, Ne) => {
                                        const Ae = A.supplierCode || "SUP-01",
                                          O = c ? `${A.name} (${Ae})` : A.name,
                                          ie =
                                            fe === "right"
                                              ? "text-right items-end"
                                              : fe === "left"
                                                ? "text-left items-start"
                                                : "text-center items-center",
                                          Me =
                                            te === "small"
                                              ? "text-[9px]"
                                              : te === "large"
                                                ? "text-[12px]"
                                                : "text-[10px]",
                                          we =
                                            te === "small"
                                              ? "text-[8px]"
                                              : te === "large"
                                                ? "text-[11px]"
                                                : "text-[9px]",
                                          Q =
                                            te === "small"
                                              ? "text-[9px]"
                                              : te === "large"
                                                ? "text-[12px]"
                                                : "text-[10px]";
                                        return jsxs(
                                          "div",
                                          {
                                            className: cn(
                                              "border-2 border-slate-900 p-3 rounded-lg flex flex-col gap-1.5 bg-white shadow-xs w-full",
                                              ie,
                                            ),
                                            children: [
                                              w &&
                                                jsx("span", {
                                                  className: cn(
                                                    "text-[11px] font-black text-slate-900 border-b border-gray-200 pb-0.5 w-full truncate",
                                                    fe === "right"
                                                      ? "text-right"
                                                      : fe === "left"
                                                        ? "text-left"
                                                        : "text-center",
                                                  ),
                                                  children:
                                                    t === "ar"
                                                      ? "ميراك للتجارة والتوكيلات"
                                                      : "MIRAK COMMERCE",
                                                }),
                                              M &&
                                                jsx("span", {
                                                  className: cn(
                                                    "text-[9px] font-bold text-[#FF6900] bg-orange-50 px-1.5 py-0.5 rounded-xs w-full truncate",
                                                    fe === "right"
                                                      ? "text-right"
                                                      : fe === "left"
                                                        ? "text-left"
                                                        : "text-center",
                                                  ),
                                                  children:
                                                    t === "ar"
                                                      ? "فرع القاهرة الرئيسي"
                                                      : "Main Cairo Hub",
                                                }),
                                              se &&
                                                jsx("p", {
                                                  className: cn(
                                                    "font-black text-slate-800 line-clamp-2 w-full leading-tight pt-0.5",
                                                    Me,
                                                    fe === "right"
                                                      ? "text-right"
                                                      : fe === "left"
                                                        ? "text-left"
                                                        : "text-center",
                                                  ),
                                                  title: O,
                                                  children: O,
                                                }),
                                              W &&
                                                jsxs("p", {
                                                  className: cn(
                                                    "font-bold text-slate-600 font-mono w-full truncate",
                                                    we,
                                                    fe === "right"
                                                      ? "text-right"
                                                      : fe === "left"
                                                        ? "text-left"
                                                        : "text-center",
                                                  ),
                                                  children: [
                                                    jsx("span", {
                                                      className:
                                                        "text-slate-400 font-sans font-medium text-[9px]",
                                                      children:
                                                        t === "ar"
                                                          ? "الموديل: "
                                                          : "Model: ",
                                                    }),
                                                    A.model || A.code || "335",
                                                  ],
                                                }),
                                              Z &&
                                                jsxs(Fragment, {
                                                  children: [
                                                    jsx("div", {
                                                      className:
                                                        "w-full flex items-center justify-center py-1",
                                                      children: jsx(Barcode, {
                                                        className:
                                                          "w-full h-10 text-slate-900",
                                                      }),
                                                    }),
                                                    jsx("p", {
                                                      className: cn(
                                                        "font-mono font-bold text-slate-700 tracking-wider w-full",
                                                        Q,
                                                        fe === "right"
                                                          ? "text-right"
                                                          : fe === "left"
                                                            ? "text-left"
                                                            : "text-center",
                                                      ),
                                                      children:
                                                        A.barcode || A.code,
                                                    }),
                                                  ],
                                                }),
                                              jsx("div", {
                                                className:
                                                  "flex justify-between items-center w-full pt-1 border-t border-slate-200 text-[10px] font-black text-slate-900",
                                                children: jsxs("span", {
                                                  children: [
                                                    t === "ar"
                                                      ? "السعر:"
                                                      : "Price:",
                                                    " ",
                                                    A.sellPrice,
                                                    " LE",
                                                  ],
                                                }),
                                              }),
                                            ],
                                          },
                                          Ne,
                                        );
                                      }),
                                  }),
                          ],
                        }),
                      }),
                    ],
                  }),
                  jsxs("div", {
                    className:
                      "h-[52px] bg-[#f3f4f6] border-t border-gray-200 px-4 flex items-center justify-end gap-2 shrink-0",
                    children: [
                      jsx("button", {
                        type: "button",
                        onClick: () => I(false),
                        className:
                          "h-[32px] px-4 rounded-[5px] border border-gray-300 text-slate-600 font-bold text-xs hover:bg-white transition-all cursor-pointer",
                        children: de.cancel,
                      }),
                      jsxs("button", {
                        type: "button",
                        onClick: () => {
                          const labels = (b || [])
                            .filter((row) => Number(row.printQty) > 0)
                            .map((row) => ({
                              barcode: String(row.barcode || row.code || ""),
                              product_name: String(
                                row.nameAr || row.name || row.nameEn || "",
                              ),
                              product_code: String(row.code || row.model || ""),
                              size_name: String(row.size || row.size_name || ""),
                              color_name: String(
                                row.color || row.color_name || "",
                              ),
                              sale_price: String(
                                row.salePrice ??
                                  row.sellPrice ??
                                  row.price ??
                                  0,
                              ),
                              offer_price: String(
                                row.offerPrice ?? row.offer_price ?? "",
                              ),
                              quantity: String(row.printQty || 1),
                              brand_name: String(row.brand || row.brand_name || ""),
                              supplier_name: String(
                                row.supplier || row.supplier_name || "",
                              ),
                              branch_name: "",
                              scale_barcode: String(
                                row.barcode || row.code || "",
                              ),
                            }))
                            .filter((row) => row.barcode);
                          if (!labels.length) {
                            alert(
                              t === "ar"
                                ? "أضف أصنافاً للطباعة أولاً"
                                : "Add items to print first",
                            );
                            return;
                          }
                          const ok = printBarcodeLabels(labels);
                          if (!ok) {
                            alert(
                              t === "ar"
                                ? "المتصفح منع نافذة الطباعة — اسمح بالنوافذ المنبثقة ثم أعد المحاولة"
                                : "Popup blocked — allow popups and try again",
                            );
                            return;
                          }
                          I(false);
                        },
                        className:
                          "h-[32px] px-6 rounded-[5px] bg-[#FF6900] text-white font-bold text-xs hover:bg-[#e55e00] transition-all shadow-xs flex items-center gap-1.5 cursor-pointer",
                        children: [
                          jsx(Printer, { className: "w-3.5 h-3.5" }),
                          jsx("span", { children: de.print }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
      }),
    ],
  });
}

export default BarcodePrintingTab;
