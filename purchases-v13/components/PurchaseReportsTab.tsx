/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * Ported from AI Studio purchases — ay (.tmp-purch-ay_reports.js).
 */
import React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';
import {
  FileText,
  Plus,
  Columns3,
  Download,
  Printer,
  ChevronRight,
  ChevronLeft,
  Save,
  MapPin,
  MoreHorizontal,
  Eye,
  Trash2,
  ClipboardList,
  Tags,
  ShoppingCart,
  TrendingUp,
  FileBarChart2,
  Calendar,
  Bell,
  RotateCcw,
  Truck,
  MessageCircle,
  Phone,
  Globe,
  LayoutGrid,
  Table2,
  Filter,
  ChevronUp,
  ChevronDown,
  ArrowUpDown,
  Pencil,
  CheckCircle2,
  Search,
  X as XIcon,
  Check,
  User,
  Landmark,
  Share2,
  FileSpreadsheet,
  Copy,
  Package,
  SlidersHorizontal,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils';
import { PurchaseReportParamsPopup } from './PurchaseReportParamsPopup';
import { ItemPriceMovementReport } from './ItemPriceMovementReport';
import { ReportFilterMultiSelect } from './purchaseStudioShared';





export function PurchaseReportsTab({lang:t,products:a=[]}){const[n,o]=React.useState(null),[l,r]=React.useState(!1),[i,p]=React.useState(!1),[x,j]=React.useState(null),u=t==="ar",y=[{id:"price-movement",icon:TrendingUp,titleAr:"تقرير حركه سعر الاصناف",titleEn:"Item Price Movement Report",descAr:"تقرير لمعرفه مدى التغير فى اسعار شراء الاصناف",descEn:"Report to see changes in item purchase prices"},{id:"purchase-movement",icon:ShoppingCart,titleAr:"تقرير حركه المشتريات",titleEn:"Purchase Movement Report",descAr:"تقرير يعرض حركه المشتريات لفرع/ كل الفروع",descEn:"Report showing purchase movement for a branch or all branches"},{id:"purchase-returns-movement",icon:RotateCcw,titleAr:"تقرير حركه مرتد مشتريات",titleEn:"Purchase Returns Movement Report",descAr:"تقرير يعرض حركه مرتد مشتريات فرع / مورد معين",descEn:"Report showing purchase returns movement for a specific branch or supplier"},{id:"top-purchased-items",icon:FileText,titleAr:"تقرير الاصناف الاكثر شراء",titleEn:"Top Purchased Items Report",descAr:"تقرير يعرض الاصناف الأكثر شراءً وتحليلاً لمعدلات الشراء",descEn:"Report showing the most purchased items and analysis of purchase rates"}],g=y.find(F=>F.id===n),w=F=>{o(F),r(!0),p(!1)},k=F=>{j(F),r(!1),p(!0)},M=()=>{r(!1),i||o(null)};return jsxs("div",{className:cn("space-y-6 flex-1",u?"rtl font-[Cairo]":"ltr"),dir:u?"rtl":"ltr",children:[l&&g&&jsx(PurchaseReportParamsPopup,{lang:t,reportTitle:u?g.titleAr:g.titleEn,products:a,onClose:M,onSubmit:k}),jsx("div",{className:"bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px]",children:jsxs("div",{className:"flex items-center justify-between h-full gap-4",children:[jsxs("div",{className:"space-y-0.5 overflow-hidden text-left rtl:text-right",children:[jsxs("h2",{className:"text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate",children:[jsx(FileBarChart2,{className:"w-5 h-5 text-orange-500 shrink-0"}),jsx("span",{className:"truncate",children:i&&g?u?g.titleAr:g.titleEn:u?"تقارير المشتريات":"Purchase Reports"})]}),jsx("p",{className:"text-[10px] sm:text-xs text-slate-500 truncate",children:i&&g?u?g.descAr:g.descEn:u?"التقارير والإحصائيات والتحليلات لعمليات المشتريات":"Reports, statistics and analysis for purchase operations"})]}),n&&jsxs("div",{className:"flex flex-col items-stretch gap-1.5 shrink-0 min-w-[150px] h-[70px]",children:[jsxs("button",{onClick:()=>{o(null),p(!1)},className:"px-4 h-[32px] flex items-center justify-center gap-2 border border-red-200 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[8px] text-[12px] font-black transition cursor-pointer mt-[2px] -mb-[2px]",children:[u?jsx(ChevronLeft,{size:14,strokeWidth:2.5}):jsx(ChevronLeft,{size:14,strokeWidth:2.5}),jsx("span",{className:"whitespace-nowrap",children:u?"الغاء ورجوع":"Cancel & Return"})]}),i&&jsx("button",{onClick:()=>r(!0),className:"px-4 h-[32px] flex items-center justify-center bg-[#FF6900] text-white hover:bg-[#e05d00] rounded-[8px] text-[12px] font-black transition cursor-pointer shadow-sm -mt-[1px]",children:jsx("span",{className:"whitespace-nowrap",children:u?"عرض معاملات التقرير":"Report Parameters"})})]})]})}),jsx("div",{className:"mt-8 flex-1",children:i?n==="price-movement"&&i?jsx(ItemPriceMovementReport,{lang:t,params:x}):jsxs("div",{className:"bg-white border border-gray-300 rounded-3xl p-12 shadow-sm min-h-[400px] flex flex-col items-center justify-center text-center transition-all duration-300",children:[jsx("div",{className:"p-6 bg-slate-50 rounded-full mb-6",children:g&&jsx(g.icon,{className:"w-12 h-12 text-slate-300"})}),jsx("h3",{className:"text-lg font-bold text-slate-800 mb-2",children:g&&(u?g.titleAr:g.titleEn)}),jsx("p",{className:"text-slate-400 font-sans text-xs max-w-md",children:u?"هذا التقرير قيد التطوير حالياً. سيتم ربطه بقاعدة البيانات وعرض النتائج في التحديث القادم.":"This report is currently under development. It will be linked to the database and results displayed in the next update."}),jsxs("div",{className:"mt-4 p-4 bg-orange-50 rounded-xl text-[11px] text-orange-700 font-bold border border-orange-100",children:[u?"المعاملات المحددة:":"Selected Parameters:",jsx("pre",{className:"mt-2 text-left rtl:text-right whitespace-pre-wrap opacity-80",children:JSON.stringify(x,null,2)})]}),jsx("button",{onClick:()=>{o(null),p(!1)},className:"mt-8 px-6 py-2 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-200 transition-colors",children:u?"العودة للتقارير":"Back to Reports"})]}):jsx("div",{className:"-mx-[8px]",children:jsx("div",{className:"grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4",children:y.map(F=>jsxs("button",{onClick:()=>w(F.id),className:"bg-white border border-gray-300 hover:border-orange-300 rounded-[8px] p-5 text-left rtl:text-right flex items-start gap-4 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 group",children:[jsx("div",{className:"p-3 bg-orange-50 text-orange-500 rounded-[8px] shrink-0 group-hover:bg-orange-500 group-hover:text-white transition-colors",children:jsx(F.icon,{size:24})}),jsxs("div",{className:"space-y-1 flex-1 min-w-0",children:[jsx("h4",{className:"text-sm font-black text-[#0a1945] truncate",children:u?F.titleAr:F.titleEn}),jsx("p",{className:"text-[11px] text-slate-500 leading-relaxed font-medium whitespace-normal line-clamp-2",children:u?F.descAr:F.descEn})]})]},F.id))})})})]})}
