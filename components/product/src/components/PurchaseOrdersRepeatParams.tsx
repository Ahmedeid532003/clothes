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

/** Studio leftovers: divisions (`mc`) + optional extra suppliers (`yc`). */
const mc = [
  { id: 'men', nameAr: 'رجالى', nameEn: 'Men' },
  { id: 'kids', nameAr: 'اطفال', nameEn: 'Kids' },
  { id: 'women', nameAr: 'حريمى', nameEn: 'Women' },
  { id: 'shoes_bags', nameAr: 'احذيه وشنط', nameEn: 'Shoes & Bags' },
];
const yc: any[] = [];

export default function PurchaseOrdersRepeatParams({lang:t,products:a=[],initialParams:n,onClose:o,onSubmit:l}){const r=t==="ar",[i,p]=React.useState((n==null?undefined:n.salesPercent)||"65"),[x,j]=React.useState((n==null?undefined:n.remainingBalance)||"2"),[u,y]=React.useState((n==null?undefined:n.filterType)||"sales"),[g,w]=React.useState((n==null?undefined:n.sortBySupplier)??true),[k,M]=React.useState((n==null?undefined:n.selectedSeason)||"current"),[F,c]=React.useState(false),[T,se]=React.useState(""),[B,W]=React.useState((n==null?undefined:n.selectedSupplierId)||"all"),[f,Z]=React.useState(false),[D,fe]=React.useState(""),[V,te]=React.useState((n==null?undefined:n.selectedDivisions)||["all"]),[ae,_]=React.useState(false),oe=React.useMemo(()=>{const v=[{id:"all",nameAr:"كل الموردين",nameEn:"All Suppliers"},{id:"sup-1",nameAr:"مكتب الروان للملابس",nameEn:"Al Rawan Clothes"},{id:"sup-2",nameAr:"مصنع النور",nameEn:"Al Noor Factory"},{id:"sup-3",nameAr:"مكتب سارة للأزياء",nameEn:"Sarah Fashion Office"},{id:"sup-4",nameAr:"شركة النيل للمصنوعات الجلدية",nameEn:"Nile Leather Co."}],S=(yc||[]).map(E=>({id:E.id,nameAr:E.name,nameEn:E.name})).filter(E=>!v.some(I=>I.id===E.id));return[...v,...S]},[]),ne=v=>{if(v==="all"){V.includes("all")||V.length===mc.length?te([]):te(["all"]);return}let S;V.includes("all")?S=mc.map(E=>E.id).filter(E=>E!==v):V.includes(v)?S=V.filter(E=>E!==v):(S=[...V,v],S.length===mc.length&&(S=["all"])),te(S.length===0?[]:S)},le=()=>V.includes("all")||V.length===mc.length?r?"كل الاقسام":"All Divisions":V.length===0?r?"لم يتم تحديد قسم":"No division selected":V.length<=2?V.map(v=>{var S;return(S=mc.find(E=>E.id===v))==null?undefined:S[r?"nameAr":"nameEn"]}).filter(Boolean).join(" ، "):r?`محدد (${V.length})`:`Selected (${V.length})`,b=()=>{if(B==="all")return r?"كل الموردين":"All Suppliers";const v=oe.find(S=>S.id===B);return v?r?v.nameAr||v.nameEn:v.nameEn||v.nameAr:r?"كل الموردين":"All Suppliers"},he=()=>{l({salesPercent:i,remainingBalance:x,filterType:u,sortBySupplier:g,selectedSeason:k,selectedSupplierId:B,supplierName:b(),selectedDivisions:V,divisionDisplayText:le()})};return jsx("div",{className:"fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs",dir:r?"rtl":"ltr",children:jsxs(motion.div,{initial:{opacity:0,scale:.95,y:10},animate:{opacity:1,scale:1,y:0},className:"bg-white rounded-[8px] shadow-2xl w-full max-w-4xl overflow-hidden flex flex-col max-h-[90vh]",children:[jsxs("div",{className:"px-4 bg-[#FF6900] text-white flex items-center justify-between rounded-t-[8px] h-[56px] shrink-0",children:[jsxs("div",{className:"flex items-center gap-2.5",children:[jsx("div",{className:"w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center shrink-0",children:jsx(Building2,{size:18,className:"text-white"})}),jsxs("div",{children:[jsx("h2",{className:"text-[14px] sm:text-[15px] font-black leading-tight",children:r?"ادخل معاملات التقرير":"Enter Report Parameters"}),jsx("p",{className:"text-[11px] font-bold text-white/90 leading-tight",children:r?"اوامر شراء وتكرار منتجات":"Purchase Orders & Items Repeat"})]})]}),jsx("button",{onClick:o,className:"p-1.5 hover:bg-black/10 rounded-lg transition cursor-pointer",children:jsx(XIcon,{size:18})})]}),jsx("div",{className:"p-6 overflow-y-auto flex-1 space-y-3.5 text-[12px]",children:jsxs("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-3.5",children:[jsxs("label",{className:cn("flex items-center gap-3 border rounded-lg p-2 bg-slate-50 h-[44px] transition-colors cursor-pointer",u==="sales"?"border-orange-500 bg-orange-50/20":"border-gray-300"),children:[jsx("input",{type:"checkbox",checked:u==="sales",onChange:()=>y("sales"),className:"w-4 h-4 rounded text-orange-500 focus:ring-orange-500 accent-orange-500 cursor-pointer"}),jsx("span",{className:"font-bold text-[12px] text-slate-700 flex-1",children:r?"مبيعات تساوي أو أعلى من :":"Sales >= :"}),jsxs("div",{className:"flex items-center gap-2 bg-white border border-gray-300 rounded px-2",onClick:v=>v.stopPropagation(),children:[jsx("span",{className:"text-slate-500 font-bold text-[11px]",children:"%"}),jsx("input",{type:"number",value:i,onChange:v=>p(v.target.value),disabled:u!=="sales",className:"w-16 h-8 outline-none text-left font-bold text-[14px] text-slate-700 disabled:bg-slate-100"})]})]}),jsxs("label",{className:cn("flex items-center gap-3 border rounded-lg p-2 bg-slate-50 h-[44px] transition-colors cursor-pointer",u==="balance"?"border-orange-500 bg-orange-50/20":"border-gray-300"),children:[jsx("input",{type:"checkbox",checked:u==="balance",onChange:()=>y("balance"),className:"w-4 h-4 rounded text-orange-500 focus:ring-orange-500 accent-orange-500 cursor-pointer"}),jsx("span",{className:"font-bold text-[12px] text-slate-700 flex-1",children:r?"الرصيد الحالي يساوي أو أقل من :":"Current balance <= :"}),jsxs("div",{className:"flex items-center gap-2 bg-white border border-gray-300 rounded px-2",onClick:v=>v.stopPropagation(),children:[jsx("span",{className:"text-slate-500 font-bold text-[11px]",children:r?"قطعة":"Pcs"}),jsx("input",{type:"number",value:x,onChange:v=>j(v.target.value),disabled:u!=="balance",className:"w-16 h-8 outline-none text-left font-bold text-[14px] text-slate-700 disabled:bg-slate-100"})]})]}),jsxs("div",{className:"relative border border-gray-300 rounded-lg bg-slate-50 h-[44px] flex items-center",children:[jsxs("button",{type:"button",onClick:()=>{Z(!f),_(false),c(false)},className:"w-full h-full px-3 flex items-center justify-between text-[13px] font-bold text-slate-700 outline-none cursor-pointer",children:[jsxs("div",{className:"flex items-center gap-2 truncate",children:[jsx(Building2,{size:16,className:"text-orange-500 shrink-0"}),jsx("span",{className:"text-slate-400 font-normal text-[11px]",children:r?"اسم المورد:":"Supplier:"}),jsx("span",{className:"truncate text-slate-800 font-bold",children:b()})]}),jsx(ChevronDown,{size:16,className:cn("text-slate-500 transition-transform shrink-0",f?"rotate-180":"")})]}),jsx(AnimatePresence,{children:f&&jsxs(Fragment,{children:[jsx("div",{className:"fixed inset-0 z-40",onClick:()=>Z(false)}),jsxs(motion.div,{initial:{opacity:0,y:-5},animate:{opacity:1,y:0},exit:{opacity:0,y:-5},className:"absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden z-50",children:[jsx("div",{className:"p-2 border-b border-gray-100",children:jsxs("div",{className:"relative",children:[jsx("input",{type:"text",value:D,onChange:v=>fe(v.target.value),placeholder:r?"بحث عن مورد...":"Search supplier...",className:"w-full text-[12px] p-2 pl-8 pr-2 rtl:pr-8 rtl:pl-2 bg-slate-50 border border-gray-200 rounded-md outline-none focus:border-orange-400 focus:bg-white transition-colors font-bold"}),jsx(Search,{size:14,className:"absolute left-2.5 rtl:right-2.5 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400"})]})}),jsx("div",{className:"max-h-52 overflow-y-auto p-1 divide-y divide-gray-50",children:oe.filter(v=>(v.nameAr||v.nameEn||v.name||"").toLowerCase().includes(D.toLowerCase())).map(v=>jsxs("button",{type:"button",onClick:()=>{W(v.id),Z(false),fe("")},className:cn("w-full text-start px-3 py-2 text-[12px] rounded-md transition-colors flex items-center justify-between cursor-pointer",B===v.id?"bg-orange-50 text-orange-600 font-bold":"text-slate-700 hover:bg-slate-50"),children:[jsx("span",{children:r?v.nameAr||v.nameEn:v.nameEn||v.nameAr}),B===v.id&&jsx(Check,{size:14,className:"text-orange-600 shrink-0"})]},v.id))})]})]})})]}),jsxs("div",{className:"relative border border-gray-300 rounded-lg bg-slate-50 h-[44px] flex items-center",children:[jsxs("button",{type:"button",onClick:()=>{_(!ae),Z(false),c(false)},className:"w-full h-full px-3 flex items-center justify-between text-[13px] font-bold text-slate-700 outline-none cursor-pointer",children:[jsxs("div",{className:"flex items-center gap-2 truncate",children:[jsx(Layers,{size:16,className:"text-orange-500 shrink-0"}),jsx("span",{className:"text-slate-400 font-normal text-[11px]",children:r?"القسم:":"Division:"}),jsx("span",{className:"truncate text-slate-800 font-bold",children:le()})]}),jsx(ChevronDown,{size:16,className:cn("text-slate-500 transition-transform shrink-0",ae?"rotate-180":"")})]}),jsx(AnimatePresence,{children:ae&&jsxs(Fragment,{children:[jsx("div",{className:"fixed inset-0 z-40",onClick:()=>_(false)}),jsxs(motion.div,{initial:{opacity:0,y:-5},animate:{opacity:1,y:0},exit:{opacity:0,y:-5},className:"absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden z-50 p-1.5 space-y-1",children:[jsx("button",{type:"button",onClick:()=>ne("all"),className:cn("w-full flex items-center justify-between px-3 py-2 text-[12px] rounded-md transition-colors cursor-pointer",V.includes("all")||V.length===mc.length?"bg-orange-50 text-orange-600 font-bold":"text-slate-700 hover:bg-slate-50"),children:jsxs("div",{className:"flex items-center gap-2",children:[jsx("input",{type:"checkbox",checked:V.includes("all")||V.length===mc.length,onChange:()=>{},className:"w-4 h-4 rounded text-orange-500 focus:ring-orange-500 accent-orange-500 pointer-events-none"}),jsx("span",{children:r?"كل الاقسام":"All Divisions"})]})}),jsx("div",{className:"border-t border-gray-100 my-1"}),mc.map(v=>{const S=V.includes("all")||V.includes(v.id);return jsx("button",{type:"button",onClick:()=>ne(v.id),className:cn("w-full flex items-center justify-between px-3 py-2 text-[12px] rounded-md transition-colors cursor-pointer",S?"bg-orange-50/50 text-slate-900 font-bold":"text-slate-700 hover:bg-slate-50"),children:jsxs("div",{className:"flex items-center gap-2",children:[jsx("input",{type:"checkbox",checked:S,onChange:()=>{},className:"w-4 h-4 rounded text-orange-500 focus:ring-orange-500 accent-orange-500 pointer-events-none"}),jsx("span",{children:r?v.nameAr:v.nameEn})]})},v.id)})]})]})})]}),jsxs("div",{className:"relative border border-gray-300 rounded-lg bg-slate-50 h-[44px] flex items-center",children:[jsxs("button",{type:"button",onClick:()=>{c(!F),Z(false),_(false)},className:"w-full h-full px-3 flex items-center justify-between text-[13px] font-bold text-slate-700 outline-none cursor-pointer",children:[jsxs("span",{children:[k==="current"&&(r?"الموسم الحالي":"Current Season"),k==="summer"&&(r?"صيفي":"Summer"),k==="winter"&&(r?"شتوي":"Winter"),k==="autumn"&&(r?"خريفي":"Autumn"),k==="spring"&&(r?"ربيعي":"Spring")]}),jsx(ChevronDown,{size:16,className:cn("text-slate-500 transition-transform",F?"rotate-180":"")})]}),jsx(AnimatePresence,{children:F&&jsxs(Fragment,{children:[jsx("div",{className:"fixed inset-0 z-40",onClick:()=>c(false)}),jsxs(motion.div,{initial:{opacity:0,y:-5},animate:{opacity:1,y:0},exit:{opacity:0,y:-5},className:"absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-50",children:[jsx("div",{className:"p-2 border-b border-gray-100",children:jsxs("div",{className:"relative",children:[jsx("input",{type:"text",value:T,onChange:v=>se(v.target.value),placeholder:r?"بحث عن موسم...":"Search season...",className:"w-full text-[12px] p-2 pl-8 pr-2 rtl:pr-8 rtl:pl-2 bg-slate-50 border border-gray-200 rounded-md outline-none focus:border-orange-400 focus:bg-white transition-colors"}),jsx(Search,{size:14,className:"absolute left-2.5 rtl:right-2.5 rtl:left-auto top-1/2 -translate-y-1/2 text-slate-400"})]})}),jsx("div",{className:"max-h-48 overflow-y-auto",children:[{value:"current",label:r?"الموسم الحالي":"Current Season"},{value:"summer",label:r?"صيفي":"Summer"},{value:"winter",label:r?"شتوي":"Winter"},{value:"autumn",label:r?"خريفي":"Autumn"},{value:"spring",label:r?"ربيعي":"Spring"}].filter(v=>v.label.toLowerCase().includes(T.toLowerCase())).map(v=>jsx("button",{type:"button",onClick:()=>{M(v.value),c(false),se("")},className:cn("w-full text-start px-3 py-2 text-[12px] transition-colors cursor-pointer",k===v.value?"bg-orange-50 text-orange-600 font-bold":"text-slate-700 hover:bg-slate-50"),children:v.label},v.value))})]})]})})]}),jsx("label",{className:cn("flex items-center gap-2 border rounded-lg p-2 bg-slate-50 h-[44px] transition-colors cursor-pointer justify-between",g?"border-orange-500 bg-orange-50/20":"border-gray-300"),children:jsxs("div",{className:"flex items-center gap-2 flex-1 justify-between",children:[jsx("span",{className:"font-bold text-[12px] text-slate-700",children:r?"ترتيب حسب المورد":"Sort by Supplier"}),jsx("input",{type:"checkbox",checked:g,onChange:v=>w(v.target.checked),className:"w-4 h-4 rounded text-orange-500 focus:ring-orange-500 accent-orange-500 cursor-pointer"})]})})]})}),jsxs("div",{className:"bg-[#f3f4f6] px-4 py-3 border-t border-gray-200 flex items-center justify-between gap-3 shrink-0",children:[jsxs("button",{type:"button",onClick:o,className:"px-4 h-[36px] bg-white hover:bg-gray-100 text-slate-700 border border-gray-300 font-bold rounded-[6px] flex items-center gap-1.5 text-xs transition-colors cursor-pointer",children:[jsx(ArrowRight,{size:14,className:"rtl:rotate-0 ltr:rotate-180"}),r?"إلغاء ورجوع":"Cancel"]}),jsxs("button",{type:"button",onClick:he,className:"px-6 h-[36px] bg-[#FF6900] hover:bg-orange-600 text-white font-black rounded-[6px] flex items-center gap-1.5 text-xs transition-colors cursor-pointer shadow-sm active:scale-95",children:[jsx(Check,{size:14}),r?"عرض التقرير":"View Report"]})]})]})})}
