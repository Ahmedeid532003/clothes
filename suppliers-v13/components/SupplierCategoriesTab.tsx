/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * Ported from AI Studio suppliers — Qy categories (exact parity).
 */
import React from 'react';
import {
  jsx,
  jsxs,
  Fragment } from 'react/jsx-runtime';
import {
  FileText,
  Plus,
  Settings,
  Download,
  Printer,
  ChevronRight,
  ChevronLeft,
  Save,
  MapPin,
  MoreVertical,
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
  Minimize2,
  Maximize2,
  Banknote,
  AlertTriangle,
  Boxes,
  Building2,
  Users,
  Layers,
  FileDown,
  Wallet,
  Percent,
  Ban,
  Send,
  MessageSquare,
  ShieldCheck,
  Info,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../lib/utils';
import {
  loadSupplierCategories,
  persistSupplierType,
  persistSupplierGroup,
  persistSupplierDepartment,
  removeSupplierType,
  removeSupplierGroup,
  removeSupplierDepartment,
} from '@/lib/canvas/supplierCategoriesPersistence';
import { whenCanvasAuthReady } from '@/lib/canvas/waitAuth';
import { confirmDelete } from '@/components/ui/confirm-dialog';
export function SupplierCategoriesTab({lang:t="ar"}: any){const[a,n]=React.useState(null),[o,l]=React.useState(null),r=b=>{n(b),setTimeout(()=>{n(null)},3e3)},[i,p]=React.useState([]),[x,j]=React.useState([]),[u,y]=React.useState([]),[g,w]=React.useState(""),[k,M]=React.useState(""),[F,c]=React.useState(""),[T,se]=React.useState(null),[B,W]=React.useState(null),[f,Z]=React.useState(""),[D,fe]=React.useState(""),V=i.filter(b=>{const he=g.toLowerCase().trim();return he?b.nameAr.includes(he)||b.nameEn.toLowerCase().includes(he)||b.id.toLowerCase().includes(he):true}),te=x.filter(b=>{const he=F.toLowerCase().trim();return he?b.nameAr.includes(he)||b.nameEn.toLowerCase().includes(he)||b.id.toLowerCase().includes(he):true}),ae=u.filter(b=>{const he=k.toLowerCase().trim();return he?b.nameAr.includes(he)||b.nameEn.toLowerCase().includes(he)||b.id.toLowerCase().includes(he):true}),_=b=>{se(b),W(null),Z(""),fe("")},oe=(b,he)=>{se(b),W(he.id),Z(he.nameAr),fe(he.nameEn)},ne=async(b,he)=>{const ok=await confirmDelete(t==="ar"?"هل أنت متأكد من حذف هذا التصنيف؟":"Are you sure you want to delete this classification?",{isAr:t==="ar"});if(!ok)return;try{if(b==="type"){const row=i.find(v=>v.id===he)||{id:he};await removeSupplierType(row);p(i.filter(v=>v.id!==he))}else if(b==="group"){const row=x.find(v=>v.id===he)||{id:he};await removeSupplierGroup(row);j(x.filter(v=>v.id!==he))}else if(b==="department"){const row=u.find(v=>v.id===he)||{id:he};await removeSupplierDepartment(row);y(u.filter(v=>v.id!==he))}r(t==="ar"?"تم الحذف بنجاح":"Deleted successfully")}catch(err){console.error(err);r((err&&(err.message||err.detail))||(t==="ar"?"فشل الحذف":"Delete failed"))}},le=async b=>{b.preventDefault();if(!f.trim())return;try{if(T==="type"){const draft={id:B||"",apiId:(i.find(he=>he.id===B)||{}).apiId,nameAr:f,nameEn:D||f};const saved=await persistSupplierType(draft,{isNew:!B});p(B?i.map(he=>he.id===B?saved:he):[saved,...i]);r(t==="ar"?(B?"تم التعديل بنجاح":"تم الإضافة بنجاح"):(B?"Updated successfully":"Added successfully"))}else if(T==="group"){const draft={id:B||"",apiId:(x.find(he=>he.id===B)||{}).apiId,nameAr:f,nameEn:D||f};const saved=await persistSupplierGroup(draft,{isNew:!B});j(B?x.map(he=>he.id===B?saved:he):[saved,...x]);r(t==="ar"?(B?"تم التعديل بنجاح":"تم الإضافة بنجاح"):(B?"Updated successfully":"Added successfully"))}else if(T==="department"){const draft={id:B||"",apiId:(u.find(he=>he.id===B)||{}).apiId,nameAr:f,nameEn:D||f};const saved=await persistSupplierDepartment(draft,{isNew:!B});y(B?u.map(he=>he.id===B?saved:he):[saved,...u]);r(t==="ar"?(B?"تم التعديل بنجاح":"تم الإضافة بنجاح"):(B?"Updated successfully":"Added successfully"))}se(null)}catch(err){console.error(err);alert((err&&err.message)||(t==="ar"?"فشل الحفظ":"Save failed"))}};React.useEffect(()=>{let cancelled=false;const run=async()=>{try{const data=await loadSupplierCategories();if(cancelled)return;p(data.types);j(data.groups);y(data.departments)}catch(err){console.error(err);r(t==="ar"?"تعذر تحميل التصنيفات من الخادم":"Failed to load categories")}};const stop=whenCanvasAuthReady("mahaly-suppliers-auth-ready",()=>{void run()});return()=>{cancelled=true;stop()}},[t]);return jsxs("div",{className:cn("space-y-6 font-sans",t==="ar"&&"rtl font-[Cairo] text-right"),children:[a&&jsxs("div",{className:"fixed bottom-5 left-5 bg-slate-900 text-white px-5 py-3 rounded-2xl shadow-xl z-50 animate-bounce flex items-center gap-2 text-xs font-bold",children:[jsx("span",{className:"w-2 h-2 rounded-full bg-orange-500 animate-pulse"}),jsx("span",{children:a})]}),jsx("div",{className:"bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px]",children:jsxs("div",{className:"flex items-center justify-between h-full gap-4",children:[jsxs("div",{className:"space-y-0.5 overflow-hidden",children:[jsxs("h2",{className:"text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate",children:[jsx(Building2,{className:"w-5 h-5 text-orange-500 shrink-0"}),jsx("span",{className:"truncate",children:t==="ar"?"تصنيفات الموردين":"Supplier Classifications"})]}),jsx("p",{className:"text-[10px] sm:text-xs text-slate-500 truncate",children:t==="ar"?"إدارة أنواع ومجموعات الموردين لتسهيل عمليات الشراء والتقارير.":"Manage supplier types and groups for streamlined procurement and reporting."})]}),jsx("div",{className:"flex items-center gap-2 shrink-0",children:jsx("span",{className:"bg-orange-50 text-orange-600 text-xs font-black px-3 h-[38px] flex items-center justify-center rounded-[8px] border border-orange-100 whitespace-nowrap",children:t==="ar"?"إجمالي التصنيفات: 3":"Total Classifications: 3"})})]})}),jsxs("div",{className:"grid grid-cols-1 xl:grid-cols-2 gap-6 mt-6 -mx-[8px]",children:[(!o||o==="type")&&jsx("div",{className:cn("bg-white border border-gray-300 rounded-[12px] p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-gray-300 transition-all",o==="type"&&"xl:col-span-2"),children:jsxs("div",{children:[jsxs("div",{className:"flex items-center justify-between border-b pb-2.5",children:[jsxs("div",{className:"flex items-center gap-2",children:[jsx("span",{className:"p-1.5 bg-blue-50 text-blue-600 rounded-xl",children:jsx(Tags,{size:16})}),jsx("h4",{className:"text-[13.8px] font-black text-slate-700",children:t==="ar"?"انواع الموردين":"Supplier Types"}),jsx("span",{className:"bg-blue-50 text-[#0a1945] text-[11.5px] font-bold px-2 py-0.5 rounded border border-blue-100",children:i.length})]}),jsxs("div",{className:"flex items-center gap-2",children:[jsx("button",{onClick:()=>l(o==="type"?null:"type"),className:"p-1 border border-gray-300 hover:border-orange-500 hover:bg-slate-50 text-slate-500 rounded-lg transition",children:o==="type"?jsx(Minimize2,{size:14}):jsx(Maximize2,{size:14})}),jsxs("button",{onClick:()=>_("type"),className:"text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer",children:[jsx(Plus,{size:12,strokeWidth:3}),jsx("span",{children:t==="ar"?"إضافة":"Add"})]})]})]}),jsx("div",{className:"pt-2",children:jsxs("div",{className:"relative w-full",children:[jsx(Search,{className:"absolute top-2.5 left-2.5 rtl:left-auto rtl:right-2.5 text-slate-400 pointer-events-none",size:12}),jsx("input",{type:"text",value:g,onChange:b=>w(b.target.value),placeholder:t==="ar"?"البحث والتصفية...":"Search and filter...",className:"w-full h-8 pl-8 pr-3 rtl:pr-8 rtl:pl-3 text-[11.5px] bg-slate-50 border border-gray-300 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all"})]})}),jsx("div",{className:"max-h-[350px] overflow-y-auto space-y-2 pt-3",children:V.map(b=>jsxs("div",{className:"p-2.5 border border-gray-300 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between",children:[jsxs("div",{children:[jsx("p",{className:"font-bold text-slate-800",children:t==="ar"?b.nameAr:b.nameEn}),jsxs("p",{className:"text-[10px] text-slate-400 font-mono",children:["ID: ",b.id]})]}),jsxs("div",{className:"flex items-center gap-1 bg-white border border-gray-300 shadow-xs rounded-lg p-0.5",children:[jsx("button",{onClick:()=>oe("type",b),className:"p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition",children:jsx(Pencil,{size:11,strokeWidth:3})}),jsx("button",{onClick:()=>ne("type",b.id),className:"p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition",children:jsx(Trash2,{size:11,strokeWidth:3})})]})]},b.id))})]})}),(!o||o==="group")&&jsx("div",{className:cn("bg-white border border-gray-300 rounded-[12px] p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-gray-300 transition-all",o==="group"&&"xl:col-span-2"),children:jsxs("div",{children:[jsxs("div",{className:"flex items-center justify-between border-b pb-2.5",children:[jsxs("div",{className:"flex items-center gap-2",children:[jsx("span",{className:"p-1.5 bg-purple-50 text-purple-600 rounded-xl",children:jsx(Boxes,{size:16})}),jsx("h4",{className:"text-[13.8px] font-black text-slate-700",children:t==="ar"?"مجموعات الموردين":"Supplier Groups"}),jsx("span",{className:"bg-purple-50 text-purple-700 text-[11.5px] font-bold px-2 py-0.5 rounded border border-purple-100",children:x.length})]}),jsxs("div",{className:"flex items-center gap-2",children:[jsx("button",{onClick:()=>l(o==="group"?null:"group"),className:"p-1 border border-gray-300 hover:border-orange-500 hover:bg-slate-50 text-slate-500 rounded-lg transition",children:o==="group"?jsx(Minimize2,{size:14}):jsx(Maximize2,{size:14})}),jsxs("button",{onClick:()=>_("group"),className:"text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer",children:[jsx(Plus,{size:12,strokeWidth:3}),jsx("span",{children:t==="ar"?"إضافة":"Add"})]})]})]}),jsx("div",{className:"pt-2",children:jsxs("div",{className:"relative w-full",children:[jsx(Search,{className:"absolute top-2.5 left-2.5 rtl:left-auto rtl:right-2.5 text-slate-400 pointer-events-none",size:12}),jsx("input",{type:"text",value:F,onChange:b=>c(b.target.value),placeholder:t==="ar"?"البحث والتصفية...":"Search and filter...",className:"w-full h-8 pl-8 pr-3 rtl:pr-8 rtl:pl-3 text-[11.5px] bg-slate-50 border border-gray-300 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all"})]})}),jsx("div",{className:"max-h-[350px] overflow-y-auto space-y-2 pt-3",children:te.map(b=>jsxs("div",{className:"p-2.5 border border-gray-300 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between",children:[jsxs("div",{children:[jsx("p",{className:"font-bold text-slate-800",children:t==="ar"?b.nameAr:b.nameEn}),jsxs("p",{className:"text-[10px] text-slate-400 font-mono",children:["ID: ",b.id]})]}),jsxs("div",{className:"flex items-center gap-1 bg-white border border-gray-300 shadow-xs rounded-lg p-0.5",children:[jsx("button",{onClick:()=>oe("group",b),className:"p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition",children:jsx(Pencil,{size:11,strokeWidth:3})}),jsx("button",{onClick:()=>ne("group",b.id),className:"p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition",children:jsx(Trash2,{size:11,strokeWidth:3})})]})]},b.id))})]})}),(!o||o==="department")&&jsx("div",{className:cn("bg-white border border-gray-300 rounded-[12px] p-5 shadow-xs space-y-4 flex flex-col justify-between hover:border-gray-300 transition-all",o==="department"&&"xl:col-span-2"),children:jsxs("div",{children:[jsxs("div",{className:"flex items-center justify-between border-b pb-2.5",children:[jsxs("div",{className:"flex items-center gap-2",children:[jsx("span",{className:"p-1.5 bg-green-50 text-green-600 rounded-xl",children:jsx(Tags,{size:16})}),jsx("h4",{className:"text-[13.8px] font-black text-slate-700",children:t==="ar"?"أقسام الموردين":"Supplier Departments"}),jsx("span",{className:"bg-green-50 text-green-700 text-[11.5px] font-bold px-2 py-0.5 rounded border border-green-100",children:u.length})]}),jsxs("div",{className:"flex items-center gap-2",children:[jsx("button",{onClick:()=>l(o==="department"?null:"department"),className:"p-1 border border-gray-300 hover:border-orange-500 hover:bg-slate-50 text-slate-500 rounded-lg transition",children:o==="department"?jsx(Minimize2,{size:14}):jsx(Maximize2,{size:14})}),jsxs("button",{onClick:()=>_("department"),className:"text-[11.5px] font-extrabold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1 rounded-lg flex items-center gap-1 transition shadow-xs cursor-pointer",children:[jsx(Plus,{size:12,strokeWidth:3}),jsx("span",{children:t==="ar"?"إضافة":"Add"})]})]})]}),jsx("div",{className:"pt-2",children:jsxs("div",{className:"relative w-full",children:[jsx(Search,{className:"absolute top-2.5 left-2.5 rtl:left-auto rtl:right-2.5 text-slate-400 pointer-events-none",size:12}),jsx("input",{type:"text",value:k,onChange:b=>M(b.target.value),placeholder:t==="ar"?"البحث والتصفية...":"Search and filter...",className:"w-full h-8 pl-8 pr-3 rtl:pr-8 rtl:pl-3 text-[11.5px] bg-slate-50 border border-gray-300 rounded-lg outline-none focus:bg-white focus:border-orange-500 transition-all"})]})}),jsx("div",{className:"max-h-[350px] overflow-y-auto space-y-2 pt-3",children:ae.map(b=>jsxs("div",{className:"p-2.5 border border-gray-300 bg-slate-50/60 rounded-xl text-[12.7px] flex items-center justify-between",children:[jsxs("div",{children:[jsx("p",{className:"font-bold text-slate-800",children:t==="ar"?b.nameAr:b.nameEn}),jsxs("p",{className:"text-[10px] text-slate-400 font-mono",children:["ID: ",b.id]})]}),jsxs("div",{className:"flex items-center gap-1 bg-white border border-gray-300 shadow-xs rounded-lg p-0.5",children:[jsx("button",{onClick:()=>oe("department",b),className:"p-1 hover:bg-slate-50 text-sky-600 rounded-lg transition",children:jsx(Pencil,{size:11,strokeWidth:3})}),jsx("button",{onClick:()=>ne("department",b.id),className:"p-1 hover:bg-slate-50 text-rose-600 rounded-lg transition",children:jsx(Trash2,{size:11,strokeWidth:3})})]})]},b.id))})]})})]}),T&&jsx("div",{className:"fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4",children:jsxs("div",{className:"bg-white rounded-[8px] w-full max-w-md border border-gray-300 shadow-2xl overflow-hidden flex flex-col",children:[jsxs("div",{className:"px-4 bg-[#FF6900] text-white flex justify-between items-center h-[56px] rounded-t-[8px] shrink-0",children:[jsx("h3",{className:"font-black text-[15px]",children:B?t==="ar"?"تعديل التصنيف":"Edit Category":t==="ar"?"إضافة تصنيف جديد":"Add New Category"}),jsx("button",{onClick:()=>se(null),className:"text-white/80 hover:text-white cursor-pointer p-1 rounded-lg hover:bg-white/10",children:jsx(XIcon,{size:18})})]}),jsxs("form",{onSubmit:le,className:"flex flex-col flex-1",children:[jsx("div",{className:"p-5 space-y-4 flex-1",children:jsxs("div",{className:"space-y-1",children:[jsx("label",{className:"text-xs font-bold text-slate-500 block",children:t==="ar"?"الاسم":"Name"}),jsx("input",{type:"text",required:true,value:f,onChange:b=>{Z(b.target.value),fe(b.target.value)},className:"w-full px-3.5 py-2 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:bg-white focus:border-[#FF6900] transition"})]})}),jsxs("div",{className:"px-4 bg-slate-50 border-t border-slate-200 flex justify-end items-center gap-2.5 h-[46px] rounded-b-[8px] shrink-0",children:[jsx("button",{type:"button",onClick:()=>se(null),className:"px-5 h-[32px] bg-white border border-gray-300 text-slate-600 font-bold rounded-[8px] text-xs cursor-pointer hover:bg-slate-100 flex items-center justify-center shadow-2xs",children:t==="ar"?"إلغاء":"Cancel"}),jsx("button",{type:"submit",className:"px-6 h-[32px] bg-[#FF6900] text-white font-bold rounded-[8px] text-xs shadow-xs cursor-pointer hover:bg-[#e05d00] flex items-center justify-center active:scale-95",children:t==="ar"?"حفظ":"Save"})]})]})]})})]})};
