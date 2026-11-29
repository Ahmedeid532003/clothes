/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * Shared Studio helpers — sales port (shared helpers) (er/hr/Er/hs).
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
  CreditCard,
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
import { ExportShareModal } from './ExportShareModal';

function ReportFilterMultiSelect({label:t,options:a,selected:n,onChange:o,isAr:l,direction:r="auto",triggerClassName:i}){const[p,x]=React.useState(!1),[j,u]=React.useState(!1),[y,g]=React.useState(""),w=React.useRef(null);React.useEffect(()=>{function T(se){w.current&&!w.current.contains(se.target)&&x(!1)}return document.addEventListener("mousedown",T),()=>document.removeEventListener("mousedown",T)},[]);const k=()=>{if(!p&&w.current)if(r==="up")u(!0);else if(r==="down")u(!1);else{const T=w.current.getBoundingClientRect(),se=window.innerHeight-T.bottom,B=T.top;se<220&&B>180?u(!0):u(!1)}x(T=>!T)},M=React.useMemo(()=>y?a.filter(T=>T.toLowerCase().includes(y.toLowerCase())):a,[a,y]),F=T=>{n.includes(T)?o(n.filter(se=>se!==T)):o([...n,T])},c=()=>{n.length===a.length?o([]):o([...a])};return jsxs("div",{className:cn("relative w-full",p?"z-40":"z-10"),ref:w,children:[jsxs("div",{onClick:k,className:cn("w-full h-[36px] bg-slate-50 border border-gray-300 text-slate-700 text-xs rounded-[5px] px-2.5 flex justify-between items-center cursor-pointer hover:border-orange-300 transition",i),children:[jsx("span",{className:"truncate flex-1 text-right rtl:text-right font-bold",children:n.length===0?t:n.length===1?n[0]:`${t} (${n.length})`}),jsx(ChevronDown,{size:14,className:cn("text-slate-400 transition-transform",p&&"rotate-180")})]}),jsx(AnimatePresence,{children:p&&jsxs(motion.div,{initial:{opacity:0,y:j?5:-5},animate:{opacity:1,y:0},exit:{opacity:0,y:j?5:-5},transition:{duration:.15},className:cn("absolute z-50 w-full bg-white border border-gray-300 rounded-[8px] shadow-2xl overflow-hidden flex flex-col max-h-[220px]",j?"bottom-full mb-1":"top-full mt-1"),children:[jsx("div",{className:"p-2 border-b border-gray-300 bg-slate-50/50",children:jsxs("div",{className:"relative",children:[jsx("input",{type:"text",value:y||"",onChange:T=>g(T.target.value),placeholder:l?"بحث...":"Search...",className:"w-full bg-white border border-gray-300 rounded-[8px] py-1.5 px-8 text-xs outline-none focus:border-orange-400 focus:ring-1 focus:ring-orange-400"}),jsx(Search,{size:13,className:"absolute top-1/2 -translate-y-1/2 left-2.5 text-slate-400"})]})}),jsxs("div",{className:"overflow-y-auto p-1 flex-1",children:[a.length>0&&jsxs("div",{onClick:c,className:"flex items-center gap-2 p-2 hover:bg-slate-50 rounded-[8px] cursor-pointer text-xs font-bold text-slate-700",children:[jsx("div",{className:cn("w-4 h-4 rounded border flex items-center justify-center transition-colors",n.length===a.length?"bg-orange-500 border-orange-500":"border-gray-300 bg-white"),children:n.length===a.length&&jsx(Check,{size:10,className:"text-white"})}),jsx("span",{children:l?"تحديد الكل":"Select All"})]}),M.length>0?M.map(T=>jsxs("div",{onClick:()=>F(T),className:"flex items-center gap-2 p-2 hover:bg-slate-50 rounded-[8px] cursor-pointer text-xs font-bold text-slate-700",children:[jsx("div",{className:cn("w-4 h-4 rounded border flex items-center justify-center transition-colors",n.includes(T)?"bg-orange-500 border-orange-500":"border-gray-300 bg-white"),children:n.includes(T)&&jsx(Check,{size:10,className:"text-white"})}),jsx("span",{children:T})]},T)):jsx("div",{className:"p-4 text-center text-xs text-slate-400",children:l?"لا توجد نتائج":"No results"})]})]})})]})};

export function ColumnCustomizerModal({isOpen:t,onClose:a,title:n,subtitle:o,columns:l,customColumnLabels:r,visibleColumns:i,onApply:p,lang:x="ar"}) {const j=x==="ar",[u,y]=React.useState({...i}),g=React.useMemo(()=>l&&l.length>0?l:r?Object.entries(r).map(([B,W])=>({key:B,labelAr:W.ar,labelEn:W.en})):[],[l,r]);if(React.useEffect(()=>{t&&y({...i})},[t,i]),!t)return null;const w=g.length,k=g.filter(B=>u[B.key]).length,M=w>0&&k===w,F=()=>{const B=!M,W={};g.forEach(f=>{W[f.key]=B}),y(W)},c=B=>{y(W=>({...W,[B]:!W[B]}))},T=()=>{p(u),a()},se=g.length>16;return jsx(AnimatePresence,{children:jsx("div",{className:"fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs",onClick:a,dir:j?"rtl":"ltr",children:jsxs(motion.div,{initial:{opacity:0,scale:.95,y:15},animate:{opacity:1,scale:1,y:0},exit:{opacity:0,scale:.95,y:15},transition:{duration:.2,ease:"easeOut"},className:cn("bg-white rounded-[8px] w-full shadow-2xl overflow-hidden border border-gray-200 flex flex-col transition-all duration-200",se?"max-w-3xl lg:max-w-4xl":"max-w-xl"),onClick:B=>B.stopPropagation(),children:[jsxs("div",{className:"bg-[#FF6900] text-white h-[56px] min-h-[56px] px-4 flex items-center justify-between shrink-0 rounded-t-[8px]",children:[jsxs("div",{className:"flex items-center gap-3",children:[jsx("div",{className:"w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0",children:jsx(SlidersHorizontal,{size:18,className:"text-white"})}),jsxs("div",{className:"flex flex-col justify-center",children:[jsx("h3",{className:"text-[14px] font-black text-white leading-tight",children:n||(j?"شاشة تخصيص الأعمدة":"Customize Columns")}),jsx("span",{className:"text-[11px] text-white/95 font-bold leading-tight mt-0.5 opacity-95",children:o||(j?"شاشة المنتجات":"Products Screen")})]})]}),jsx("button",{onClick:a,className:"p-1.5 hover:bg-white/20 text-white rounded-lg transition-colors cursor-pointer",title:j?"إغلاق":"Close",children:jsx(XIcon,{size:18})})]}),jsxs("div",{className:"p-4 sm:p-5 max-h-[70vh] overflow-y-auto custom-scrollbar bg-white",children:[jsxs("div",{className:"flex items-center justify-between mb-3 px-0.5",children:[jsx("p",{className:"text-xs font-bold text-slate-500",children:j?"اختر الأعمدة المراد إظهارها في الجدول:":"Select columns to display in table:"}),jsx("span",{className:"text-[11px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full",children:j?`${k} من ${w} أعمدة مفعلة`:`${k} of ${w} selected`})]}),jsx("div",{className:cn("grid gap-2",se?"grid-cols-1 sm:grid-cols-2 md:grid-cols-3":"grid-cols-1 sm:grid-cols-2"),children:g.map(B=>{const W=!!u[B.key];return jsxs("button",{type:"button",onClick:()=>c(B.key),className:cn("h-[38px] min-h-[38px] max-h-[38px] px-3 rounded-[5px] border transition-all duration-150 flex items-center gap-2.5 select-none cursor-pointer text-start active:scale-[0.98]",W?"border-[#FF6900] bg-orange-50/40 text-[#FF6900] shadow-2xs":"border-white bg-slate-50/80 hover:bg-slate-100/90 text-slate-700 shadow-2xs hover:border-slate-200"),children:[jsx(LayoutGrid,{size:15,className:cn("shrink-0 transition-colors",W?"text-[#FF6900]":"text-slate-400")}),jsx("span",{className:cn("text-[12px] font-bold truncate flex-1 leading-none transition-colors",W?"text-[#FF6900]":"text-slate-700"),children:j?B.labelAr:B.labelEn}),W&&jsx(Check,{size:14,className:"text-[#FF6900] shrink-0 stroke-[2.5]"})]},B.key)})})]}),jsxs("div",{className:"bg-[#f3f4f6] px-4 h-[46px] min-h-[46px] border-t border-gray-200 flex items-center justify-between shrink-0 rounded-b-[8px]",children:[jsxs("label",{className:"flex items-center gap-2 cursor-pointer select-none group",children:[jsxs("div",{className:"relative flex items-center justify-center",children:[jsx("input",{type:"checkbox",checked:M,onChange:F,className:"peer h-4 w-4 cursor-pointer appearance-none rounded-[5px] border-2 border-gray-300 bg-white checked:border-[#FF6900] checked:bg-[#FF6900] transition-all"}),jsx("svg",{className:"pointer-events-none absolute h-2.5 w-2.5 text-white opacity-0 peer-checked:opacity-100 transition-opacity",xmlns:"http://www.w3.org/2000/svg",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"3.5",strokeLinecap:"round",strokeLinejoin:"round",children:jsx("polyline",{points:"20 6 9 17 4 12"})})]}),jsx("span",{className:"text-xs font-bold text-slate-700 group-hover:text-[#FF6900] transition-colors",children:j?"اختيار الكل":"Select All"})]}),jsxs("div",{className:"flex items-center gap-2",children:[jsxs("button",{type:"button",onClick:a,className:"h-[32px] px-3.5 border border-red-100 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[8px] text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs active:scale-95",children:[jsx("span",{children:j?"الغاء ورجوع":"Cancel"}),j?jsx(ChevronLeft,{size:13,className:"opacity-70"}):jsx(ChevronRight,{size:13,className:"opacity-70"})]}),jsxs("button",{type:"button",onClick:T,className:"h-[32px] px-4 bg-[#FF6900] hover:bg-[#e05d00] text-white rounded-[8px] text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer shadow-sm active:scale-95",children:[jsx(Check,{size:14,className:"stroke-[2.5]"}),jsx("span",{children:j?"تطبيق":"Apply"})]})]})]})]})})})};

export function ExportDataButton({lang:t="ar",hideText:a=!1,onToast:n,onExportPdf:o,onExportExcel:l,onExportCsv:r,onCopy:i,onPrint:p,onWhatsapp:x,className:j,buttonClassName:u,style:y,data:g=[],title:w,screenTitle:k,filename:M}) {const[F,c]=React.useState(!1),T=k||w||M||(t==="ar"?"تقرير البيانات":"Data Report");return jsxs(Fragment,{children:[jsx("div",{className:cn("relative inline-block text-left rtl:text-right",j),style:y,children:jsxs("button",{type:"button",onClick:()=>c(!0),className:cn("w-full h-full font-black rounded-lg border border-gray-300 transition-all flex items-center justify-center cursor-pointer text-[11px] uppercase tracking-wider select-none active:scale-95",a?"p-0 w-[32px] h-[32px] min-h-[32px] flex-shrink-0 bg-white hover:bg-orange-50 hover:border-orange-400 text-orange-500 shadow-sm":"min-h-[38px] px-4 gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-orange-600 shadow-sm",u),title:t==="ar"?"تصدير البيانات":"Export Data",children:[jsx(Download,{size:14}),!a&&jsx("span",{className:"whitespace-nowrap",children:t==="ar"?"تصدير البيانات":"Export Data"})]})}),jsx(ExportShareModal,{isOpen:F,onClose:()=>c(!1),title:T,data:g,lang:t})]})};

