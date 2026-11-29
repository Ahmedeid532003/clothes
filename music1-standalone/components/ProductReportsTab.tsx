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

import PurchaseOrdersRepeatReport from './PurchaseOrdersRepeatReport';
import StagnantItemsReturnReport from './StagnantItemsReturnReport';
import StoreValueReport from './StoreValueReport';
import ItemMovementReport from './ItemMovementReport';
import ItemsMovementReport from './ItemsMovementReport';
import StoreDocumentsReport from './StoreDocumentsReport';
import BranchMovementReport from './BranchMovementReport';
import PurchaseOrdersRepeatParams from './PurchaseOrdersRepeatParams';
import StagnantItemsReturnParams from './StagnantItemsReturnParams';
import { StoreValueReportParamsPopup } from './StoreValueReportParamsPopup';
import ItemMovementParams from './ItemMovementParams';
import ItemsMovementParams from './ItemsMovementParams';
import StoreDocumentsParams from './StoreDocumentsParams';
import BranchMovementParams from './BranchMovementParams';

export function ProductReportsTab({lang:t,products:a=[],purchaseOrders:n=[],setPurchaseOrders:o,groups:l=[]}){const[r,i]=React.useState(null),[p,x]=React.useState(false),[j,u]=React.useState(null),y=()=>{var F,c,T,se,B,W;if(!r||!j)return null;let M=[];if(r==="purchase-orders-repeat"){if(j.supplierName&&M.push(jsx("span",{children:t==="ar"?`المورد: ${j.supplierName}`:`Supplier: ${j.supplierName}`},"sup")),j.divisionDisplayText&&M.push(jsx("span",{children:t==="ar"?`القسم: ${j.divisionDisplayText}`:`Division: ${j.divisionDisplayText}`},"div")),j.filterType==="sales"?M.push(jsx("span",{children:t==="ar"?`المبيعات: >= ${j.salesPercent}%`:`Sales: >= ${j.salesPercent}%`},"sales")):M.push(jsx("span",{children:t==="ar"?`الرصيد: <= ${j.remainingBalance} قطعة`:`Balance: <= ${j.remainingBalance} pcs`},"bal")),j.selectedSeason){const f=j.selectedSeason==="current"?t==="ar"?"الموسم الحالي":"Current Season":j.selectedSeason;M.push(jsx("span",{children:t==="ar"?`الموسم: ${f}`:`Season: ${f}`},"season"))}}else if(r==="stagnant-items-return"){if(j.supplierName&&M.push(jsx("span",{children:t==="ar"?`المورد: ${j.supplierName}`:`Supplier: ${j.supplierName}`},"sup")),j.divisionDisplayText&&M.push(jsx("span",{children:t==="ar"?`القسم: ${j.divisionDisplayText}`:`Division: ${j.divisionDisplayText}`},"div")),j.filterType==="salesPercent"?M.push(jsx("span",{children:t==="ar"?`المبيعات: <= ${j.salesPercent}%`:`Sales: <= ${j.salesPercent}%`},"sales")):M.push(jsx("span",{children:t==="ar"?`المبيعات من الصنف: <= ${j.maxSoldQty} قطعة`:`Item Sales: <= ${j.maxSoldQty} pcs`},"qty")),j.selectedSeason){const f=j.selectedSeason==="current"?t==="ar"?"الموسم الحالي":"Current Season":j.selectedSeason;M.push(jsx("span",{children:t==="ar"?`الموسم: ${f}`:`Season: ${f}`},"season"))}}else if(r==="item-movement"){const f=j.selectedProduct;M=[jsx("span",{children:t==="ar"?`الباركود: ${(f==null?void 0:f.barcode)||j.barcode||"6221234567890"}`:`Barcode: ${(f==null?void 0:f.barcode)||j.barcode||"6221234567890"}`},"barcode"),jsx("span",{children:t==="ar"?`الموديل: ${(f==null?void 0:f.model)||(f==null?void 0:f.code)||j.model||"SP-2024"}`:`Model: ${(f==null?void 0:f.model)||(f==null?void 0:f.code)||j.model||"SP-2024"}`},"model"),jsx("span",{children:t==="ar"?`الصنف: ${(f==null?void 0:f.nameAr)||(f==null?void 0:f.name)||j.searchTerm||"تيشيرت صيفي"}`:`Item: ${(f==null?void 0:f.name)||(f==null?void 0:f.nameAr)||j.searchTerm||"Summer T-Shirt"}`},"name")]}else if(r==="store-documents"){const f=(F=j.branches)==null?undefined:F.join(", ");if(f&&f!=="كل الفروع"&&f!=="All Branches"?M.push(jsx("span",{children:t==="ar"?`الفرع: ${f}`:`Branch: ${f}`},"branch")):M.push(jsx("span",{children:t==="ar"?"الفرع: كل الفروع":"Branch: All Branches"},"branch")),j.selectedProduct){const D=j.selectedProduct,fe=t==="ar"?D.nameAr||D.name:D.name||D.nameAr;M.push(jsx("span",{children:t==="ar"?`الصنف: ${fe} (${D.barcode})`:`Item: ${fe} (${D.barcode})`},"prod"))}let Z=t==="ar"?"كل المستندات":"All Documents";j.docTypes&&j.docTypes.length>0?Z=j.docTypes.join(", "):j.docType&&(Z=j.docType),M.push(jsx("span",{children:t==="ar"?`المستند: ${Z}`:`Document: ${Z}`},"doc")),j.fromDate&&j.toDate&&M.push(jsx("span",{children:t==="ar"?`التاريخ: ${j.fromDate} - ${j.toDate}`:`Date: ${j.fromDate} - ${j.toDate}`},"date"))}else if(r==="store-value"){const f=(c=j.branches)==null?undefined:c.join(", "),Z=(T=j.suppliers)==null?undefined:T.join(", ");f&&f!=="كل الفروع"&&f!=="All Branches"?M.push(jsx("span",{children:t==="ar"?`الفرع: ${f}`:`Branch: ${f}`},"branch")):M.push(jsx("span",{children:t==="ar"?"الفرع: كل الفروع":"Branch: All Branches"},"branch")),Z&&Z.length>0&&Z!=="كل الموردين"&&Z!=="All Suppliers"&&M.push(jsx("span",{children:t==="ar"?`المورد: ${Z}`:`Supplier: ${Z}`},"supplier"))}else if(r==="items-movement"){const f=(se=j.branches)==null?undefined:se.join(", ");f&&f!=="كل الفروع"&&f!=="All Branches"?M.push(jsx("span",{children:t==="ar"?`الفرع: ${f}`:`Branch: ${f}`},"branch")):M.push(jsx("span",{children:t==="ar"?"الفرع: كل الفروع":"Branch: All Branches"},"branch")),(B=j.suppliers)!=null&&B.length&&M.push(jsx("span",{children:t==="ar"?`المورد: ${j.suppliers.join(", ")}`:`Supplier: ${j.suppliers.join(", ")}`},"supplier")),j.fromDate&&j.toDate&&M.push(jsx("span",{children:t==="ar"?`التاريخ: ${j.fromDate} - ${j.toDate}`:`Date: ${j.fromDate} - ${j.toDate}`},"date"))}else if(r==="branch-movement")j.branchNameAr&&M.push(jsx("span",{children:t==="ar"?`الفرع: ${j.branchNameAr}`:`Branch: ${j.branchNameEn||j.branchNameAr}`},"branch")),j.movementTypeNameAr&&M.push(jsx("span",{children:t==="ar"?`الحركة: ${j.movementTypeNameAr}`:`Movement: ${j.movementTypeNameEn||j.movementTypeNameAr}`},"type")),j.fromDate&&j.toDate&&M.push(jsx("span",{children:t==="ar"?`الفترة: ${j.fromDate} إلى ${j.toDate}`:`Period: ${j.fromDate} to ${j.toDate}`},"date"));else{if((W=j.branches)!=null&&W.length){const f=j.branches.join(", ");M.push(jsx("span",{children:t==="ar"?`الفرع: ${f}`:`Branch: ${f}`},"branch"))}j.fromDate&&j.toDate&&M.push(jsx("span",{children:t==="ar"?`التاريخ: ${j.fromDate} - ${j.toDate}`:`Date: ${j.fromDate} - ${j.toDate}`},"date"))}return jsx("div",{className:"h-[26px] bg-[#FF6900] rounded-[6px] px-4 flex flex-wrap items-center gap-6 text-white text-[11px] font-bold mb-[10px] shadow-sm -mx-[8px] sm:mx-0 overflow-hidden shrink-0 !mt-[10px] relative z-10 w-auto",children:M.map((f,Z)=>jsx("div",{className:"flex items-center gap-2 whitespace-nowrap",children:f},Z))})},g=[{id:"item-movement",icon:ArrowRightLeft,iconColor:"orange",titleAr:"تقرير حركه صنف",titleEn:"Item Movement Report",descAr:"تقرير يعرض حركه الصنف لفرع او كل الافرع",descEn:"Report displaying item movement for a branch or all branches"},{id:"items-movement",icon:Layers,iconColor:"orange",titleAr:"تقرير حركه الاصناف التجميعيه",titleEn:"Items Movement Report",descAr:"تقرير حركه اصناف مورد معين او فرع , قسم , موسم , براند , مجموعه ,",descEn:"Report on item movement for a specific supplier, branch, department, season, brand, group"},{id:"purchase-orders-repeat",icon:BellRing,iconColor:"orange",titleAr:"اوامر شراء وتكرار منتجات",titleEn:"Purchase Orders & Items Repeat",descAr:"تقرير تنبيهات شراء وتكرار المنتجات ومعدلات المبيعات ونواقص المخزون وإصدار أوامر الشراء",descEn:"Report for purchasing alerts, reordering fast-selling products, and generating purchase orders"},{id:"stagnant-items-return",icon:RefreshCcw,iconColor:"orange",titleAr:"اصناف راكده يجب ارجاعها",titleEn:"Stagnant Items to Return",descAr:"كشف بالاصناف التى لم يباع منها وراده او مباع قطعه واحده فقط ومطلوب ارجاعها",descEn:"Inventory report for stagnant products with 0 or only 1 unit sold to issue purchase return orders"},{id:"store-documents",icon:Files,iconColor:"orange",titleAr:"تقرير مستندات المخازن",titleEn:"Store Documents Report",descAr:"اعرض اى مستند حركه اذون اضافه تحويل مبيعات مشتريات .... الخ",descEn:"Display any movement document: addition vouchers, transfers, sales, purchases, etc."},{id:"store-value",icon:Building2,iconColor:"orange",titleAr:"تقرير ارصده وقيمه مخزن -فرع",titleEn:"Store/Branch Balances & Value Report",descAr:"تقرير تفصيلى بكميات الارصده وقيمه المخزون بسعر الشراء - بيع - عرض لمخزن / فرع",descEn:"Detailed report of stock quantities and inventory value at purchase - sale - promo prices for store/branch"},{id:"branch-movement",icon:Activity,iconColor:"orange",titleAr:"تقرير حركه فرع",titleEn:"Branch Movement Report",descAr:"تقرير عرض حركه فرع شاملة من مبيعات ومشتريات وأذون تحويل وصرف وإهلاك وقيود محاسبية",descEn:"Comprehensive branch movements including sales, purchases, transfers, issues, destruction, and journal entries"}],w=r?g.find(M=>M.id===r):null,k=M=>{x(true),i(M)};return jsxs("div",{className:cn("space-y-6 flex-1",t==="ar"?"rtl font-[Cairo]":"ltr"),dir:t==="ar"?"rtl":"ltr",children:[jsx(Fragment,{children:r?jsxs("div",{className:"space-y-6 flex-1",children:[w&&jsx("div",{className:"bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px]",children:jsxs("div",{className:"flex items-center justify-between h-full gap-4",children:[jsxs("div",{className:"space-y-0.5 overflow-hidden text-left rtl:text-right",children:[jsxs("h2",{className:"text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate",children:[jsx(w.icon,{className:"w-5 h-5 text-orange-500 shrink-0"}),jsx("span",{className:"truncate",children:t==="ar"?w.titleAr:w.titleEn})]}),jsx("p",{className:"text-[10px] sm:text-xs text-slate-500 truncate",children:t==="ar"?w.descAr:w.descEn})]}),jsxs("div",{className:"flex flex-col items-stretch gap-1.5 shrink-0 min-w-[150px] h-[70px]",children:[jsxs("button",{onClick:()=>{i(null),u(null)},className:"px-4 h-[32px] flex items-center justify-center gap-2 border border-red-200 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[8px] text-[12px] font-black transition cursor-pointer mt-[2px] -mb-[2px]",children:[t==="ar"?jsx(ArrowLeft,{size:14,strokeWidth:2.5}):jsx(ArrowLeft,{size:14,strokeWidth:2.5}),jsx("span",{className:"whitespace-nowrap",children:t==="ar"?"الغاء ورجوع":"Cancel & Return"})]}),jsx("button",{onClick:()=>x(true),className:"px-4 h-[32px] flex items-center justify-center bg-[#FF6900] text-white hover:bg-[#e05d00] rounded-[8px] text-[12px] font-black transition cursor-pointer shadow-sm -mt-[1px]",children:jsx("span",{className:"whitespace-nowrap",children:t==="ar"?"عرض معاملات التقرير":"Report Parameters"})})]})]})}),y(),r==="purchase-orders-repeat"&&j?jsx(PurchaseOrdersRepeatReport,{lang:t,params:j,products:a,purchaseOrders:n,setPurchaseOrders:o,groups:l}):r==="stagnant-items-return"&&j?jsx(StagnantItemsReturnReport,{lang:t,params:j,products:a,purchaseOrders:n,setPurchaseOrders:o,groups:l}):r==="store-value"&&j?jsx(StoreValueReport,{lang:t}):r==="item-movement"&&j?jsx(ItemMovementReport,{lang:t,params:j}):r==="items-movement"&&j?jsx(ItemsMovementReport,{lang:t,params:j}):r==="store-documents"&&j?jsx(StoreDocumentsReport,{lang:t,params:j}):r==="branch-movement"&&j?jsx(BranchMovementReport,{lang:t,params:j,onBackToParams:()=>x(true)}):jsx("div",{className:"bg-white border border-orange-500 rounded-3xl p-8 shadow-sm min-h-[400px] flex flex-col items-center justify-center text-center transition-all duration-300",children:jsx("span",{className:"text-slate-400 font-sans text-xs",children:t==="ar"?"هذا التقرير قيد التطوير وسيتم ربطه بالصفحة الخاصة به قريباً":"This report is under development and will be linked to its page soon"})})]}):jsxs(Fragment,{children:[jsx("div",{className:"bg-white shadow-sm border border-gray-300 rounded-[12px] h-[76px] pt-[9px] pb-[9px] px-[10px] my-0 -mx-[8px]",children:jsx("div",{className:"flex items-center justify-between h-full gap-4",children:jsxs("div",{className:"space-y-0.5 overflow-hidden text-left rtl:text-right",children:[jsxs("h2",{className:"text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate",children:[jsx(FileBarChart2,{className:"w-5 h-5 text-orange-500 shrink-0"}),jsx("span",{className:"truncate",children:t==="ar"?"تقارير الاصناف":"Products Reports"})]}),jsx("p",{className:"text-[10px] sm:text-xs text-slate-500 truncate",children:t==="ar"?"تقارير تفصيليه عن الاصناف الارصده مستندات المخازن وحركه المخزون":"Detailed reports on products, balances, store documents and inventory movement"})]})})}),jsx("div",{className:"mt-8 flex-1 -mx-[8px]",children:jsx("div",{className:"grid grid-cols-1 md:grid-cols-2 gap-4",children:g.map(M=>jsxs("button",{onClick:()=>k(M.id),className:"bg-white border border-gray-300 hover:border-orange-300 rounded-[8px] p-5 text-left rtl:text-right flex items-start gap-4 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 group",children:[jsx("div",{className:"p-3 bg-orange-50 text-orange-500 rounded-[8px] shrink-0 group-hover:bg-orange-500 group-hover:text-white transition-colors",children:jsx(M.icon,{size:22})}),jsxs("div",{className:"space-y-1 flex-1 min-w-0",children:[jsx("h4",{className:"text-sm font-black text-[#0a1945] font-sans truncate",children:t==="ar"?M.titleAr:M.titleEn}),jsx("p",{className:"text-[11px] text-slate-450 leading-relaxed font-sans whitespace-normal line-clamp-2",children:t==="ar"?M.descAr:M.descEn})]})]},M.id))})})]})}),p&&jsxs(Fragment,{children:[r==="purchase-orders-repeat"&&jsx(PurchaseOrdersRepeatParams,{lang:t,products:a,initialParams:j,onClose:()=>{x(false),j||i(null)},onSubmit:M=>{u(M),x(false)}}),r==="stagnant-items-return"&&jsx(StagnantItemsReturnParams,{lang:t,products:a,initialParams:j,onClose:()=>{x(false),j||i(null)},onSubmit:M=>{u(M),x(false)}}),r==="store-value"&&jsx(StoreValueReportParamsPopup,{lang:t,products:[],onClose:()=>{x(false),j||i(null)},onSubmit:M=>{u(M),x(false)}}),r==="item-movement"&&jsx(ItemMovementParams,{lang:t,products:[],onClose:()=>{x(false),j||i(null)},onSubmit:M=>{u(M),x(false)}}),r==="items-movement"&&jsx(ItemsMovementParams,{lang:t,products:[],onClose:()=>{x(false),j||i(null)},onSubmit:M=>{u(M),x(false)}}),r==="store-documents"&&jsx(StoreDocumentsParams,{lang:t,products:[],onClose:()=>{x(false),j||i(null)},onSubmit:M=>{u(M),x(false)}}),r==="branch-movement"&&jsx(BranchMovementParams,{lang:t,products:[],onClose:()=>{x(false),j||i(null)},onSubmit:M=>{u(M),x(false)}})]})]})}

export default ProductReportsTab;
