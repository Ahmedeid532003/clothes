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

export default function BulkPriceModificationPopup({lang:t,products:a,onClose:n,onReview:o}){const l=t==="ar",[r,i]=React.useState("increase"),[p,x]=React.useState("value"),[j,u]=React.useState(""),[y,g]=React.useState([]),[w,k]=React.useState([]),[M,F]=React.useState([]),[c,T]=React.useState([]),[se,B]=React.useState([]),[W,f]=React.useState([]),[Z,D]=React.useState([]),fe=he=>Array.from(new Set(a.map(v=>v[he]).filter(Boolean))),V=fe("supplier"),te=fe("department"),ae=fe("season"),_=fe("brand"),oe=fe("category"),ne=fe("subcategory"),le=fe("location"),b=()=>{o({modType:r,calcMethod:p,modValue:Number(j)||0,filters:{suppliers:y,departments:w,seasons:M,brands:c,categories:se,subcategories:W,locations:Z}})};return jsx("div",{className:"fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm",dir:l?"rtl":"ltr",children:jsxs(motion.div,{initial:{opacity:0,scale:.95,y:10},animate:{opacity:1,scale:1,y:0},className:"bg-white rounded-[8px] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]",children:[jsxs("div",{className:"flex items-center justify-between px-4 bg-[#FF6900] text-white h-[46px] min-h-[46px] max-h-[46px] rounded-t-[8px] shrink-0 select-none",children:[jsx("div",{className:"flex items-center gap-2",children:jsx("h2",{className:"text-[14px] font-black text-white tracking-wide",children:l?"إنشاء تعديل أسعار مجمع":"Create Bulk Price Modification"})}),jsx("button",{type:"button",onClick:n,className:"w-7 h-7 flex items-center justify-center rounded-full bg-white/20 hover:bg-white/30 text-white transition-colors cursor-pointer",children:jsx(XIcon,{size:16})})]}),jsxs("div",{className:"p-4 sm:p-5 overflow-y-auto flex-1 space-y-4",children:[jsxs("div",{className:"flex flex-col sm:flex-row items-stretch sm:items-end gap-3 w-full bg-slate-50 p-3 rounded-lg border border-gray-200",children:[jsxs("div",{className:"w-full sm:w-[175px] shrink-0",children:[jsx("label",{className:"block text-[11px] font-bold text-slate-700 mb-1",children:l?"نوع التعديل":"Modification Type"}),jsxs("select",{value:r,onChange:he=>i(he.target.value),className:"w-full bg-white border border-gray-300 rounded-[5px] h-[34px] px-2 text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] cursor-pointer",children:[jsx("option",{value:"increase",children:l?"زياده قيمه الاسعار":"Increase Price"}),jsx("option",{value:"decrease",children:l?"خفض قيمه الاسعار":"Decrease Price"})]})]}),jsxs("div",{className:"w-full sm:w-[165px] shrink-0",children:[jsx("label",{className:"block text-[11px] font-bold text-slate-700 mb-1",children:l?"طريقه احتساب التعديل":"Calculation Method"}),jsxs("select",{value:p,onChange:he=>x(he.target.value),className:"w-full bg-white border border-gray-300 rounded-[5px] h-[34px] px-2 text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] cursor-pointer",children:[jsx("option",{value:"value",children:l?"قيمة نقدية ثابتة":"Fixed Cash Value"}),jsx("option",{value:"percentage",children:l?"نسبة مئوية (%)":"Percentage (%)"})]})]}),jsxs("div",{className:"w-full sm:w-[110px] shrink-0",children:[jsx("label",{className:"block text-[11px] font-bold text-slate-700 mb-1",children:l?"قيمه التعديل":"Adjustment Value"}),jsx("div",{className:"relative",children:jsx("input",{type:"number",value:j??"",onChange:he=>u(he.target.value),placeholder:"0.00",className:"w-full bg-white border border-gray-300 rounded-[5px] h-[34px] px-2 text-xs font-black text-slate-800 outline-none focus:border-[#FF6900] text-center"})})]})]}),jsxs("div",{className:"space-y-2",children:[jsx("div",{className:"text-xs font-black text-slate-800 border-b border-gray-200 pb-1 flex items-center justify-between",children:jsx("span",{children:l?"معاملات الاختيار والفلترة:":"Selection & Filter Parameters:"})}),jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-3 pt-1",children:[jsx(StudioFilterMultiSelect,{label:l?"اختر المورد":"Select Supplier",options:V,selected:y,onChange:g,isAr:l}),jsx(StudioFilterMultiSelect,{label:l?"اختر القسم":"Select Department",options:te,selected:w,onChange:k,isAr:l}),jsx(StudioFilterMultiSelect,{label:l?"اختر الموسم":"Select Season",options:ae,selected:M,onChange:F,isAr:l}),jsx(StudioFilterMultiSelect,{label:l?"اختر البراند":"Select Brand",options:_,selected:c,onChange:T,isAr:l}),jsx(StudioFilterMultiSelect,{label:l?"اختر مجموعة الصنف":"Select Category",options:oe,selected:se,onChange:B,isAr:l}),jsx(StudioFilterMultiSelect,{label:l?"اختر بند الصنف":"Select Subcategory",options:ne,selected:W,onChange:f,isAr:l}),jsx(StudioFilterMultiSelect,{label:l?"اختر مكان الصنف":"Select Location",options:le,selected:Z,onChange:D,isAr:l})]}),jsx("p",{className:"text-xs text-slate-500 mt-4 text-center",children:l?"سيتم جلب جميع الأصناف التي تتطابق مع الفلاتر المحددة. إذا لم تقم بتحديد خيارات في فلتر معين، سيتم تجاهله.":"All items matching the selected filters will be fetched. If no options are selected in a filter, it will be ignored."})]})]}),jsxs("div",{className:"px-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between h-[46px] rounded-b-[8px] shrink-0",children:[jsxs("button",{type:"button",onClick:n,className:"flex items-center justify-center gap-1.5 px-5 h-[32px] border border-gray-300 text-slate-700 bg-white hover:bg-slate-100 rounded-[5px] text-[12px] font-bold transition cursor-pointer shadow-xs active:scale-95",children:[l?jsx(ArrowRight,{size:14}):jsx(ArrowLeft,{size:14}),jsx("span",{children:l?"إلغاء ورجوع":"Cancel"})]}),jsx("button",{type:"button",onClick:b,disabled:!j||Number(j)<=0,className:"px-8 h-[32px] bg-[#FF6900] hover:bg-[#e05d00] text-white font-black rounded-[5px] text-[12px] shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center cursor-pointer active:scale-95",children:l?"استعراض":"Review"})]})]})})}

export { StudioFilterMultiSelect as MultiSelect } from './productStudioShared';
