/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * Ported from AI Studio product management — exact parity.
 */
import React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';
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
  SlidersHorizontal,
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
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils';
import {
  ColumnCustomizerModal,
  ExportDataButton,
  StudioFilterMultiSelect,
  StudioCheckMultiSelect,
  StudioOfferMultiSelect,
} from './productStudioShared';
import { ExportShareModal } from './ExportShareModal';

export function StoreValueReportParamsPopup({lang:t,products:a,onClose:n,onSubmit:o}){const l=t==="ar",[r,i]=React.useState([]),[p,x]=React.useState([]),[j,u]=React.useState([]),[y,g]=React.useState([]),[w,k]=React.useState([]),[M,F]=React.useState([]),[c,T]=React.useState([]),[se,B]=React.useState([]),W=ne=>Array.from(new Set((a||[]).map(le=>le[ne]).filter(Boolean))),f=W("branch"),Z=W("supplier"),D=W("department"),fe=W("season"),V=W("brand"),te=W("category"),ae=W("subcategory"),_=W("location"),oe=()=>{o({branches:r,suppliers:p,departments:j,seasons:y,brands:w,categories:M,subcategories:c,locations:se})};return jsx("div",{className:"fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto",dir:l?"rtl":"ltr",children:jsxs(motion.div,{initial:{opacity:0,scale:.95,y:10},animate:{opacity:1,scale:1,y:0},className:"bg-white rounded-[8px] shadow-2xl w-full max-w-4xl flex flex-col my-auto relative",children:[jsxs("div",{className:"px-4 bg-[#FF6900] text-white flex items-center justify-between rounded-t-[8px] h-[56px] shrink-0",children:[jsxs("div",{className:"flex items-center gap-2.5",children:[jsx("div",{className:"w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center shrink-0",children:jsx(Building2,{size:18,className:"text-white"})}),jsxs("div",{children:[jsx("h2",{className:"text-[14px] sm:text-[15px] font-black leading-tight",children:l?"ادخل معاملات التقرير":"Enter Report Parameters"}),jsx("p",{className:"text-[11px] font-bold text-white/90 leading-tight",children:l?"تقرير ارصده وقيمه مخزن / فرع":"Store/Branch Balances & Value Report"})]})]}),jsx("button",{onClick:n,className:"p-1.5 hover:bg-black/10 rounded-lg transition cursor-pointer",children:jsx(XIcon,{size:18})})]}),jsx("div",{className:"p-6 flex-1 overflow-visible",children:jsxs("div",{children:[jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-4",children:[jsxs("div",{className:"flex flex-col gap-4",children:[jsx(StudioFilterMultiSelect,{label:l?"اختر المورد":"Select Supplier",options:Z,selected:p,onChange:x,isAr:l}),jsx(StudioFilterMultiSelect,{label:l?"اختر الموسم":"Select Season",options:fe,selected:y,onChange:g,isAr:l}),jsx(StudioFilterMultiSelect,{label:l?"اختر مجموعة الصنف":"Select Category",options:te,selected:M,onChange:F,isAr:l}),jsx(StudioFilterMultiSelect,{label:l?"اختر مكان الصنف":"Select Location",options:_,selected:se,onChange:B,isAr:l,direction:"up"})]}),jsxs("div",{className:"flex flex-col gap-4",children:[jsx(StudioFilterMultiSelect,{label:l?"اختر الفرع / المخزن":"Select Branch / Store",options:f,selected:r,onChange:i,isAr:l}),jsx(StudioFilterMultiSelect,{label:l?"اختر القسم":"Select Department",options:D,selected:j,onChange:u,isAr:l}),jsx(StudioFilterMultiSelect,{label:l?"اختر البراند":"Select Brand",options:V,selected:w,onChange:k,isAr:l}),jsx(StudioFilterMultiSelect,{label:l?"اختر بند الصنف":"Select Subcategory",options:ae,selected:c,onChange:T,isAr:l,direction:"up"})]})]}),jsx("p",{className:"text-xs text-slate-500 mt-4 text-center",children:l?"سيتم جلب جميع الأصناف التي تتطابق مع الفلاتر المحددة. إذا لم تقم بتحديد خيارات في فلتر معين، سيتم تجاهله.":"All items matching the selected filters will be fetched. If no options are selected in a filter, it will be ignored."})]})}),jsxs("div",{className:"px-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between h-[46px] rounded-b-[8px] shrink-0",children:[jsxs("button",{onClick:n,className:"flex items-center justify-center gap-1.5 px-5 h-[36px] border border-red-100 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[5px] text-[12px] font-bold transition cursor-pointer shadow-sm active:scale-95",children:[jsx("span",{children:l?"الغاء ورجوع":"Cancel & Return"}),l?jsx(ArrowLeft,{size:14,className:"opacity-70"}):jsx(ArrowRight,{size:14,className:"opacity-70"})]}),jsx("button",{onClick:oe,className:"px-8 h-[36px] bg-[#FF6900] hover:bg-[#e05d00] text-white font-black rounded-[6px] text-[12px] shadow-sm transition-colors flex items-center justify-center cursor-pointer active:scale-95",children:l?"استعراض":"Review"})]})]})})}

export default StoreValueReportParamsPopup;
