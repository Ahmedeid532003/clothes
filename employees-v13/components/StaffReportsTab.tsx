/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck
/**
 * Staff Reports (تقارير الموظفين) — exact AI Studio parity.
 * Hub cards → params modal → report views (Studio chrome + columns).
 */
import React from 'react';
import { jsx, jsxs, Fragment } from 'react/jsx-runtime';
import { AnimatePresence, motion } from 'motion/react';
import {
  FileBarChart2,
  TrendingUp,
  BadgePercent,
  Users,
  CalendarDays,
  FileSpreadsheet,
  Gift,
  ClipboardList,
  Wallet,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  X as XIcon,
  Building2,
  Network,
  Layers,
  LayoutList,
  Search,
  Filter,
  Settings2,
  Download,
  LayoutGrid,
  List,
  ArrowUpRight,
  ArrowDownRight,
  Check,
} from 'lucide-react';
import { cn } from '../lib/utils';

const DEFAULT_DEPTS = [
  { id: 'D1', nameAr: 'الإدارة المالية والخزينة', nameEn: 'Finance & Treasury' },
  { id: 'D2', nameAr: 'المبيعات والتشغيل', nameEn: 'Sales & Operations' },
  { id: 'D3', nameAr: 'الموارد البشرية', nameEn: 'Human Resources' },
];
const DEFAULT_SECTIONS = [
  { id: 'S1', deptId: 'D1', nameAr: 'الخزينة الرئيسية', nameEn: 'Main Treasury' },
  { id: 'S2', deptId: 'D2', nameAr: 'فروع التجزئة والأكشاك', nameEn: 'Retail Branches' },
  { id: 'S3', deptId: 'D2', nameAr: 'اللوجستيات والمخازن', nameEn: 'Logistics & Warehouses' },
];
const DEFAULT_STAFF = [
  { id: 'EMP-001', name: 'Ahmed Manshawy', nameAr: 'أحمد عبد الرحمن المنشاوي', departmentId: 'D2', role: 'Branch Manager', roleAr: 'مدير فرع', baseSalary: 12000, hireDate: '2023-01-15', status: 'Active', branch: 'فرع الممر', commRate: 2.5 },
  { id: 'EMP-002', name: 'Sara Nabil', nameAr: 'سارة نبيل', departmentId: 'D2', role: 'Sales Officer', roleAr: 'موظفة مبيعات', baseSalary: 6500, hireDate: '2024-03-01', status: 'Active', branch: 'فرع المسرح الروماني', commRate: 3 },
  { id: 'EMP-003', name: 'Karim Hassan', nameAr: 'كريم حسن', departmentId: 'D1', role: 'Cashier', roleAr: 'أمين خزنة', baseSalary: 5500, hireDate: '2022-08-20', status: 'Active', branch: 'الفرع الرئيسي', commRate: 0 },
  { id: 'EMP-004', name: 'Farida Kamel', nameAr: 'فريدة كامل', departmentId: 'D3', role: 'HR Specialist', roleAr: 'أخصائي موارد بشرية', baseSalary: 8000, hireDate: '2021-11-10', status: 'Active', branch: 'الفرع الرئيسي', commRate: 0 },
  { id: 'EMP-005', name: 'Tarek Alaa', nameAr: 'طارق علاء', departmentId: 'D2', role: 'Sales Lead', roleAr: 'مشرف مبيعات', baseSalary: 9000, hireDate: '2023-06-05', status: 'Active', branch: 'فرع سعد زغلول', commRate: 2 },
];

const DETAILED_SALES_ROWS = [
  { id: 'ds1', date: '2026-11-05', branch: 'فرع الممر', invoiceNo: '50012', seller: 'أحمد عبد الرحمن المنشاوي', barcode: '6223001001', modelName: 'Slim Fit Denim Jeans', qty: 2, sellPrice: 850, totalSell: 1700, isReturn: false },
  { id: 'ds2', date: '2026-11-06', branch: 'فرع المسرح الروماني', invoiceNo: '50018', seller: 'سارة نبيل', barcode: '6223001044', modelName: 'Waterproof Winter Jacket', qty: 1, sellPrice: 2200, totalSell: 2200, isReturn: false },
  { id: 'ds3', date: '2026-11-08', branch: 'فرع الممر', invoiceNo: '50021', seller: 'أحمد عبد الرحمن المنشاوي', barcode: '6223001001', modelName: 'Slim Fit Denim Jeans', qty: 1, sellPrice: 850, totalSell: 850, isReturn: true },
  { id: 'ds4', date: '2026-11-12', branch: 'فرع سعد زغلول', invoiceNo: '50033', seller: 'طارق علاء', barcode: '6223001088', modelName: 'Classic Summer T-Shirt', qty: 4, sellPrice: 320, totalSell: 1280, isReturn: false },
  { id: 'ds5', date: '2026-11-15', branch: 'فرع المسرح الروماني', invoiceNo: '50040', seller: 'سارة نبيل', barcode: '6223001102', modelName: 'Leather Casual Sneakers', qty: 1, sellPrice: 1450, totalSell: 1450, isReturn: false },
];


function hm({label:t,icon:a,value:n,options:o,onChange:l,isAr:r,placeholder:i}){const[p,x]=React.useState(false),[j,u]=React.useState(""),y=React.useRef(null);React.useEffect(()=>{function w(k){y.current&&!y.current.contains(k.target)&&x(false)}return document.addEventListener("mousedown",w),()=>document.removeEventListener("mousedown",w)},[]);const g=React.useMemo(()=>{if(!j.trim())return o;const w=j.toLowerCase();return o.filter(k=>k.toLowerCase().includes(w))},[o,j]);return jsxs("div",{className:"flex flex-col gap-1.5 relative w-full",ref:y,children:[jsxs("label",{className:"text-xs font-bold text-slate-700 flex items-center gap-1.5",children:[a&&jsx(a,{size:14,className:"text-[#FF6900]"}),jsx("span",{children:t})]}),jsxs("div",{onClick:()=>{x(!p),u("")},className:cn("w-full h-10 bg-slate-50 border border-gray-300 rounded-[8px] px-3 flex items-center justify-between cursor-pointer hover:border-orange-400 hover:bg-white transition-all shadow-2xs select-none",p&&"border-[#FF6900] ring-2 ring-orange-100 bg-white"),children:[jsx("span",{className:"text-xs font-bold text-slate-800 truncate",children:n||i}),jsx(ChevronDown,{size:16,className:cn("text-slate-400 transition-transform duration-200 shrink-0",p&&"rotate-180 text-[#FF6900]")})]}),jsx(AnimatePresence,{children:p&&jsxs(motion.div,{initial:{opacity:0,y:-4},animate:{opacity:1,y:0},exit:{opacity:0,y:-4},transition:{duration:.15},className:"absolute z-50 top-full mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-xl overflow-hidden",children:[o.length>5&&jsx("div",{className:"p-2 border-b border-gray-100 bg-slate-50/70",children:jsxs("div",{className:"relative",children:[jsx("input",{type:"text",value:j,onChange:w=>u(w.target.value),placeholder:r?"بحث...":"Search...",className:"w-full h-8 pl-8 pr-8 text-xs bg-white border border-gray-300 rounded-[6px] outline-none focus:border-[#FF6900]",autoFocus:true}),jsx(Search,{size:14,className:cn("absolute top-2 text-slate-400 pointer-events-none",r?"right-2.5":"left-2.5")}),j&&jsx("button",{type:"button",onClick:()=>u(""),className:cn("absolute top-2 text-slate-400 hover:text-slate-600 cursor-pointer",r?"left-2.5":"right-2.5"),children:jsx(XIcon,{size:14})})]})}),jsx("div",{className:"max-h-52 overflow-y-auto divide-y divide-slate-50",children:g.length>0?g.map(w=>{const k=w===n;return jsxs("div",{onClick:()=>{l(w),x(false)},className:cn("px-3 py-2 text-xs flex items-center justify-between cursor-pointer transition-colors",k?"bg-orange-50/80 text-[#FF6900] font-bold":"text-slate-700 hover:bg-slate-100 font-medium"),children:[jsx("span",{className:"truncate",children:w}),k&&jsx(Check,{size:14,className:"text-[#FF6900] shrink-0"})]},w)}):jsx("div",{className:"p-3 text-center text-xs text-slate-400",children:r?"لا توجد نتائج مطابقة":"No matching results"})})]})})]})}

function StaffReportParamsModal({lang:t,report:a,departments:n,sections:o,staff:l,initialParams:r,onClose:i,onSubmit:p}){const x=t==="ar",j=()=>{const z=new Date,$=z.getFullYear(),H=String(z.getMonth()+1).padStart(2,"0"),P=new Date($,z.getMonth()+1,0).getDate();return{from:`${$}-${H}-01`,to:`${$}-${H}-${String(P).padStart(2,"0")}`}},u=j(),[y,g]=React.useState((r==null?undefined:r.fromDate)||u.from),[w,k]=React.useState((r==null?undefined:r.toDate)||u.to),[M,F]=React.useState((r==null?undefined:r.filterByHireDate)??false),[c,T]=React.useState((r==null?undefined:r.displayType)||"table"),[se,B]=React.useState((r==null?undefined:r.salesMode)||"detailed"),[W,f]=React.useState((r==null?undefined:r.filterByInvoiceNo)??false),[Z,D]=React.useState((r==null?undefined:r.specificInvoiceNo)||""),fe=x?"اختر فرع معين":"Select Specific Branch",V=x?"كل الادارات":"All Departments",te=x?"كل الاقسام":"All Sections",ae=x?"كل الموظفين":"All Employees",[_,oe]=React.useState((r==null?undefined:r.branch)||fe),[ne,le]=React.useState((r==null?undefined:r.department)||V),[b,he]=React.useState((r==null?undefined:r.section)||te),[v,S]=React.useState((r==null?undefined:r.employee)||ae),E=React.useMemo(()=>[fe,x?"كل الفروع":"All Branches",x?"الفرع الرئيسي":"Main Branch",x?"فرع الممر":"Al-Mamar Branch",x?"فرع المسرح الروماني":"Roman Theater Branch",x?"فرع سعد زغلول":"Saad Zaghloul Branch"],[x,fe]),I=React.useMemo(()=>{const z=n.map($=>x?$.nameAr:$.nameEn);return[V,...z]},[n,x,V]),re=React.useMemo(()=>{let z=o;if(ne!==V){const H=n.find(P=>(x?P.nameAr:P.nameEn)===ne);H&&(z=o.filter(P=>P.deptId===H.id))}const $=z.map(H=>x?H.nameAr:H.nameEn);return[te,...$]},[o,n,ne,x,V,te]),xe=React.useMemo(()=>{let z=l;if(ne!==V){const H=n.find(P=>(x?P.nameAr:P.nameEn)===ne);H&&(z=z.filter(P=>P.departmentId===H.id))}const $=z.map(H=>{const P=x&&H.nameAr||H.name;return`${H.id} - ${P}`});return[ae,...$]},[l,n,ne,x,V,ae]),C=z=>{z.preventDefault(),p({fromDate:y,toDate:w,branch:_,department:ne,section:b,employee:v,filterByHireDate:M,displayType:c,salesMode:se,filterByInvoiceNo:W,specificInvoiceNo:Z.trim()})},N=a.icon||FileBarChart2,q=a.id==="profile",Y=a.id==="payroll",de=a.id==="detailed_sales";return jsx("div",{className:"fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-xs",dir:x?"rtl":"ltr",children:jsxs(motion.div,{initial:{opacity:0,scale:.96,y:8},animate:{opacity:1,scale:1,y:0},exit:{opacity:0,scale:.96,y:8},transition:{duration:.2},className:"bg-white rounded-[8px] shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh] border border-gray-100",children:[jsxs("div",{className:"px-4 bg-[#FF6900] text-white flex items-center justify-between rounded-t-[8px] h-[56px] shrink-0",children:[jsxs("div",{className:"flex items-center gap-2.5 min-w-0",children:[jsx("div",{className:"w-8 h-8 bg-white/20 rounded-[8px] flex items-center justify-center shrink-0",children:jsx(N,{size:18,className:"text-white"})}),jsxs("div",{className:"min-w-0",children:[jsx("h2",{className:"text-[14px] sm:text-[15px] font-black truncate leading-tight",children:x?"ادخل معاملات التقرير":"Enter Report Parameters"}),jsx("p",{className:"text-[11px] font-bold text-white/90 truncate leading-tight",children:x?a.titleAr:a.titleEn})]})]}),jsx("button",{type:"button",onClick:i,className:"p-1.5 hover:bg-black/10 rounded-lg transition cursor-pointer shrink-0 text-white",title:x?"إغلاق":"Close",children:jsx(XIcon,{size:18})})]}),jsxs("form",{onSubmit:C,className:"overflow-y-auto overflow-x-hidden flex-1 p-5 sm:p-6 space-y-5",children:[jsxs("div",{className:"bg-orange-50/40 border border-orange-100 rounded-xl p-4 space-y-3.5",children:[q?jsxs("div",{className:"flex items-center justify-between gap-2 flex-wrap",children:[jsxs("label",{className:"text-xs font-bold text-slate-800 flex items-center gap-2 cursor-pointer select-none",children:[jsx("input",{type:"checkbox",checked:M,onChange:z=>F(z.target.checked),className:"w-4 h-4 rounded text-[#FF6900] accent-[#FF6900] focus:ring-orange-400 cursor-pointer"}),jsx(CalendarDays,{size:15,className:"text-[#FF6900]"}),jsx("span",{className:cn(M?"text-slate-900 font-black":"text-slate-600 font-bold"),children:x?"فلترة بتاريخ التعيين":"Filter by Hire Date"})]}),M&&jsx("button",{type:"button",onClick:()=>{const z=j();g(z.from),k(z.to)},className:"text-[11px] font-bold text-[#FF6900] hover:underline cursor-pointer",children:x?"الشهر الحالي":"Current Month"})]}):jsxs("div",{className:"flex items-center justify-between",children:[jsxs("span",{className:"text-xs font-bold text-slate-800 flex items-center gap-1.5",children:[jsx(CalendarDays,{size:15,className:"text-[#FF6900]"}),jsx("span",{children:x?"الفترة":"Period"})]}),jsx("button",{type:"button",onClick:()=>{const z=j();g(z.from),k(z.to)},className:"text-[11px] font-bold text-[#FF6900] hover:underline cursor-pointer",children:x?"الشهر الحالي (افتراضي)":"Current Month (Default)"})]}),jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 gap-3.5",children:[jsxs("div",{className:"flex flex-col gap-1.5",children:[jsx("label",{className:cn("text-xs font-bold",q&&!M?"text-slate-400":"text-slate-700"),children:x?"من تاريخ":"From Date"}),jsx("input",{type:"date",value:y,disabled:q?!M:false,onChange:z=>g(z.target.value),className:cn("w-full h-10 border rounded-[8px] text-xs font-bold px-3 transition-all outline-none",q&&!M?"bg-slate-100/90 border-slate-200 text-slate-400 cursor-not-allowed select-none":"bg-white border-gray-300 focus:border-[#FF6900] focus:ring-1 focus:ring-orange-200"),required:q?M:true})]}),jsxs("div",{className:"flex flex-col gap-1.5",children:[jsx("label",{className:cn("text-xs font-bold",q&&!M?"text-slate-400":"text-slate-700"),children:x?"إلى تاريخ":"To Date"}),jsx("input",{type:"date",value:w,disabled:q?!M:false,onChange:z=>k(z.target.value),className:cn("w-full h-10 border rounded-[8px] text-xs font-bold px-3 transition-all outline-none",q&&!M?"bg-slate-100/90 border-slate-200 text-slate-400 cursor-not-allowed select-none":"bg-white border-gray-300 focus:border-[#FF6900] focus:ring-1 focus:ring-orange-200"),required:q?M:true})]})]}),q&&jsxs("div",{className:"pt-3 border-t border-orange-200/60 flex flex-col gap-1.5",children:[jsxs("label",{className:"text-xs font-bold text-slate-700 flex items-center gap-1.5",children:[jsx(LayoutList,{size:14,className:"text-[#FF6900]"}),jsx("span",{children:x?"اختر نوع العرض":"Select Display Type"})]}),jsxs("div",{className:"relative w-full",children:[jsxs("select",{value:c,onChange:z=>T(z.target.value),className:"w-full h-10 bg-white border border-gray-300 rounded-[8px] px-3.5 pr-8 rtl:pr-3.5 rtl:pl-8 text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:ring-1 focus:ring-orange-200 cursor-pointer shadow-2xs appearance-none",children:[jsx("option",{value:"table",children:x?"جدول بيانات":"Data Table"}),jsx("option",{value:"brief",children:x?"نموذج مختصر لكل موظف":"Brief Form for Each Employee"}),jsx("option",{value:"full",children:x?"نموذج كامل لكل موظف":"Full Form for Each Employee"})]}),jsx(ChevronDown,{size:16,className:"absolute top-3 rtl:left-3 ltr:right-3 text-slate-400 pointer-events-none"})]})]}),Y&&jsxs("div",{className:"pt-3 border-t border-orange-200/60 flex flex-col gap-1.5",children:[jsxs("label",{className:"text-xs font-bold text-slate-700 flex items-center gap-1.5",children:[jsx(LayoutList,{size:14,className:"text-[#FF6900]"}),jsx("span",{children:x?"نوع العرض":"Display Type"})]}),jsxs("div",{className:"relative w-full",children:[jsxs("select",{value:c,onChange:z=>T(z.target.value),className:"w-full h-10 bg-white border border-gray-300 rounded-[8px] px-3.5 pr-8 rtl:pr-3.5 rtl:pl-8 text-xs font-bold text-slate-800 outline-none focus:border-[#FF6900] focus:ring-1 focus:ring-orange-200 cursor-pointer shadow-2xs appearance-none",children:[jsx("option",{value:"table",children:x?"جدول بيانات":"Data Table"}),jsx("option",{value:"card",children:x?"كارت لكل موظف":"Card per Employee"}),jsx("option",{value:"envelope",children:x?"كارت على ظهر ظرف":"Card on Envelope Back"}),jsx("option",{value:"thermal",children:x?"كارت ورق حرارى":"Thermal Paper Card"})]}),jsx(ChevronDown,{size:16,className:"absolute top-3 rtl:left-3 ltr:right-3 text-slate-400 pointer-events-none"})]})]}),de&&jsxs("div",{className:"pt-3.5 border-t border-orange-200/60 space-y-3.5",children:[jsxs("div",{className:"flex items-center gap-6 flex-wrap",children:[jsxs("label",{className:"flex items-center gap-2 cursor-pointer font-bold text-xs text-slate-800 select-none",children:[jsx("input",{type:"checkbox",checked:se==="detailed",onChange:()=>B("detailed"),className:"w-4 h-4 rounded text-[#FF6900] accent-[#FF6900] focus:ring-orange-400 cursor-pointer"}),jsx("span",{className:cn(se==="detailed"?"text-[#FF6900] font-black":"text-slate-700"),children:x?"المبيعات التفصيلية":"Detailed Sales"})]}),jsxs("label",{className:"flex items-center gap-2 cursor-pointer font-bold text-xs text-slate-800 select-none",children:[jsx("input",{type:"checkbox",checked:se==="summary",onChange:()=>B("summary"),className:"w-4 h-4 rounded text-[#FF6900] accent-[#FF6900] focus:ring-orange-400 cursor-pointer"}),jsx("span",{className:cn(se==="summary"?"text-[#FF6900] font-black":"text-slate-700"),children:x?"المبيعات الإجمالية":"Summary Sales"})]})]}),jsxs("div",{className:"flex flex-col sm:flex-row sm:items-center gap-3",children:[jsxs("label",{className:"flex items-center gap-2 cursor-pointer font-bold text-xs text-slate-800 select-none shrink-0",children:[jsx("input",{type:"checkbox",checked:W,onChange:z=>f(z.target.checked),className:"w-4 h-4 rounded text-[#FF6900] accent-[#FF6900] focus:ring-orange-400 cursor-pointer"}),jsx("span",{className:cn(W?"text-slate-900 font-black":"text-slate-700 font-bold"),children:x?"مبيعات برقم فاتورة معينة":"Sales with specific invoice no."})]}),jsx("div",{className:"flex-1 min-w-[180px]",children:jsx("input",{type:"text",value:Z,disabled:!W,onChange:z=>D(z.target.value),placeholder:x?"أدخل رقم الفاتورة (مثال: 50001)...":"Enter invoice number (e.g. 50001)...",className:cn("w-full h-9 px-3 rounded-[6px] border text-xs font-bold font-mono outline-none transition-all",W?"bg-white border-gray-300 focus:border-[#FF6900] focus:ring-1 focus:ring-orange-200 text-slate-800":"bg-slate-100/90 border-slate-200 text-slate-400 cursor-not-allowed select-none")})})]})]})]}),jsxs("div",{className:"grid grid-cols-1 sm:grid-cols-2 gap-4",children:[jsx(hm,{label:x?"اختيار الفرع":"Select Branch",icon:Building2,value:_,options:E,onChange:oe,isAr:x,placeholder:fe}),jsx(hm,{label:x?"اختيار الإدارة":"Select Department",icon:Network,value:ne,options:I,onChange:z=>{le(z),he(te),S(ae)},isAr:x,placeholder:V}),jsx(hm,{label:x?"اختيار القسم":"Select Section",icon:Layers,value:b,options:re,onChange:z=>{he(z),S(ae)},isAr:x,placeholder:te}),jsx(hm,{label:x?"اختيار اسم الموظف":"Select Employee",icon:Users,value:v,options:xe,onChange:S,isAr:x,placeholder:ae})]}),jsx("p",{className:"text-[11px] text-slate-500 text-center pt-2",children:x?"سيتم عرض بيانات التقرير وفق المعاملات المحددة أعلاه، ويمكنك إعادة تعديل المعاملات في أي وقت.":"Report data will be generated based on the chosen parameters above, and you can re-adjust them at any time."})]}),jsxs("div",{className:"px-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0 h-[46px] rounded-b-[8px]",children:[jsxs("button",{type:"button",onClick:i,className:"flex items-center justify-center gap-1.5 px-5 h-[32px] border border-red-100 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[8px] text-[12px] font-bold transition cursor-pointer shadow-2xs active:scale-95",children:[jsx("span",{children:x?"الغاء ورجوع":"Cancel & Return"}),x?jsx(ChevronLeft,{size:14,className:"opacity-70"}):jsx(ChevronRight,{size:14,className:"opacity-70"})]}),jsxs("button",{type:"button",onClick:C,className:"px-6 h-[32px] bg-[#FF6900] hover:bg-[#e05d00] text-white font-black rounded-[8px] text-[12px] shadow-sm transition-colors cursor-pointer active:scale-95 flex items-center justify-center gap-1.5",children:[jsx(FileBarChart2,{size:14}),jsx("span",{children:x?"عرض التقرير":"View Report"})]})]})]})})}

const REPORT_CARDS = [
  { id: 'detailed_sales', icon: TrendingUp, titleAr: 'مبيعات الموظفين التفصيليه', titleEn: 'Detailed Employee Sales Report', descAr: 'تقرير تفصيلي بفواتير مبيعات الموظفين', descEn: 'Detailed report of employee sales invoices and returns' },
  { id: 'commission', icon: BadgePercent, titleAr: 'تقرير عمولات الموظفين والمبيعات', titleEn: 'Employee Sales Commissions Report', descAr: 'إجمالي المبيعات وعمولات البيع المستحقة عن فترة معينة', descEn: 'Total sales and earned sales commissions for a specific period' },
  { id: 'profile', icon: Users, titleAr: 'تقرير بيانات وملفات الموظفين', titleEn: 'Employee Profiles & Directory Report', descAr: 'بيانات الموظفين، الإدارات، الأقسام، المسميات الوظيفية، الرواتب وتواريخ التعيين', descEn: 'Comprehensive staff registry, departments, job titles, base salaries and hire dates' },
  { id: 'attendance_review', icon: CalendarDays, titleAr: 'تقرير مراجعة الحضور', titleEn: 'Attendance Review Report', descAr: 'مراجعة ايام الحضور خلال الشهر', descEn: 'Reviewing attendance days during the month' },
  { id: 'payroll', icon: FileSpreadsheet, titleAr: 'تقرير مسيرات وكشوف الرواتب', titleEn: 'Monthly Payroll Sheets & Summary Report', descAr: 'كشوفات الرواتب المعتمدة، البدلات، الاستقطاعات، والسلف وصافي المرتبات', descEn: 'Certified payroll summaries, basic wages, allowances, loan cuts and net pay' },
  { id: 'bonus_deduct', icon: Gift, titleAr: 'تقرير المكافآت والخصومات', titleEn: 'Rewards, Penalties & Deductions Report', descAr: 'سجل الحوافز والمكافآت والخصومات الإدارية وصافي التأثير المالي للموظفين', descEn: 'Consolidated records of bonuses, penalties, deductions and net financial impact' },
  { id: 'attendance', icon: ClipboardList, titleAr: 'تقرير الحضور والإنصراف والورديات', titleEn: 'Attendance, Shifts & Time Logs Report', descAr: 'سجلات الحضور اليومي، فترات الورديات، ساعات العمل الفعلية، وأوقات التأخير', descEn: 'Daily biometric logs, shift rosters, registered duty hours, clock-in and delays' },
  { id: 'disbursals', icon: Wallet, titleAr: 'تقرير أذونات صرف الرواتب والسلف', titleEn: 'Salary Disbursals & Advances Report', descAr: 'حركات الصرف المعتمدة، الخزائن الصادر منها، أرقام السندات، وتواريخ الصرف', descEn: 'Issued salary payment vouchers, advance payments, safe sources and audit dates' },
];

function ParamsBar({ lang, params, reportId }) {
  const c = lang === 'ar';
  if (!params) return null;
  const items = [];
  const branch = !params.branch || String(params.branch).includes('اختر') || String(params.branch).includes('Select Specific')
    ? (c ? 'كل الفروع' : 'All Branches') : params.branch;
  items.push({ label: c ? 'الفرع' : 'Branch', val: branch });
  const dept = !params.department || String(params.department).includes('كل الادارات') || String(params.department).includes('All Departments')
    ? (c ? 'كل الإدارات' : 'All Departments') : params.department;
  items.push({ label: c ? 'الإدارة' : 'Department', val: dept });
  if (params.section && !String(params.section).includes('كل') && !String(params.section).includes('All Sections')) {
    items.push({ label: c ? 'القسم' : 'Section', val: params.section });
  }
  if (params.employee && !String(params.employee).includes('كل') && !String(params.employee).includes('All Employees')) {
    items.push({ label: c ? 'الموظف' : 'Employee', val: params.employee });
  }
  if (reportId === 'profile') {
    items.push({
      label: c ? 'فلترة التعيين' : 'Hire Date Filter',
      val: params.filterByHireDate ? `${params.fromDate} إلى ${params.toDate}` : (c ? 'غير مفعلة' : 'Disabled'),
    });
  } else if (params.fromDate && params.toDate) {
    items.push({ label: c ? 'الفترة' : 'Date Range', val: `${params.fromDate} إلى ${params.toDate}` });
  }
  if (reportId === 'detailed_sales') {
    items.push({
      label: c ? 'نوع التقرير' : 'Report Type',
      val: params.salesMode === 'summary' ? (c ? 'المبيعات الإجمالية' : 'Summary Sales') : (c ? 'المبيعات التفصيلية' : 'Detailed Sales'),
    });
  }
  if (reportId === 'payroll') {
    const dt = params.displayType === 'card' ? (c ? 'كارت لكل موظف' : 'Card per Employee')
      : params.displayType === 'envelope' ? (c ? 'كارت على ظهر ظرف' : 'Card on Envelope Back')
      : params.displayType === 'thermal' ? (c ? 'كارت ورق حرارى' : 'Thermal Paper Card')
      : (c ? 'جدول بيانات' : 'Data Table');
    items.push({ label: c ? 'نوع العرض' : 'View Type', val: dt });
  }
  return jsx('div', {
    className: 'bg-[#FF6900] text-white rounded-[6px] h-[26px] min-h-[26px] max-h-[26px] px-3 flex items-center justify-between gap-3 text-[11px] font-bold shadow-xs mt-[10px] mb-[10px] overflow-hidden',
    children: jsx('div', {
      className: 'flex items-center gap-x-4 overflow-x-auto no-scrollbar whitespace-nowrap',
      children: items.map((it, i) => jsxs('span', {
        className: 'flex items-center gap-1.5 whitespace-nowrap',
        children: [
          jsxs('span', { className: 'text-white/80 font-normal', children: [it.label, ':'] }),
          jsx('span', { children: it.val }),
          i < items.length - 1 ? jsx('span', { className: 'text-white/40', children: '|' }) : null,
        ],
      }, i)),
    }),
  });
}

function ReportToolbar({ lang, search, setSearch, viewMode, setViewMode, salesMode, setSalesMode, showSalesMode }) {
  const c = lang === 'ar';
  return jsxs('div', {
    className: 'bg-white border border-gray-300 rounded-[8px] p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 mb-3',
    children: [
      jsxs('div', {
        className: 'flex items-center gap-2 flex-1 min-w-0',
        children: [
          jsxs('div', {
            className: 'relative flex-1 max-w-md',
            children: [
              jsx(Search, { size: 14, className: 'absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none rtl:right-3 ltr:left-3 ltr:right-auto' }),
              jsx('input', {
                type: 'text',
                value: search,
                onChange: (e) => setSearch(e.target.value),
                placeholder: c ? 'بحث في التقرير...' : 'Search report...',
                className: 'w-full h-9 pr-9 pl-3 bg-slate-50 border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:border-[#FF6900] rtl:pr-9 rtl:pl-3 ltr:pl-9 ltr:pr-3',
              }),
            ],
          }),
          jsx('button', {
            type: 'button',
            className: 'h-9 w-9 flex items-center justify-center border border-gray-300 rounded-[8px] bg-white hover:border-[#FF6900] cursor-pointer',
            title: c ? 'بحث متقدم' : 'Advanced Search',
            children: jsx(Filter, { size: 14, className: 'text-[#FF6900]' }),
          }),
        ],
      }),
      jsxs('div', {
        className: 'flex items-center gap-2',
        children: [
          jsx('button', { type: 'button', className: 'h-9 w-9 flex items-center justify-center border border-gray-300 rounded-[8px] bg-white hover:border-[#FF6900] cursor-pointer', title: c ? 'تصدير البيانات' : 'Export Data', children: jsx(Download, { size: 14, className: 'text-[#FF6900]' }) }),
          jsx('button', { type: 'button', className: 'h-9 w-9 flex items-center justify-center border border-gray-300 rounded-[8px] bg-white hover:border-[#FF6900] cursor-pointer', title: c ? 'تخصيص الأعمدة' : 'Customize Columns', children: jsx(Settings2, { size: 14, className: 'text-[#FF6900]' }) }),
          showSalesMode ? jsxs('select', {
            value: salesMode,
            onChange: (e) => setSalesMode(e.target.value),
            className: 'h-9 px-2 bg-white border border-gray-300 rounded-[8px] text-xs font-bold outline-none focus:border-[#FF6900] cursor-pointer',
            children: [
              jsx('option', { value: 'detailed', children: c ? 'المبيعات التفصيلية' : 'Detailed Sales' }),
              jsx('option', { value: 'summary', children: c ? 'المبيعات الإجمالية' : 'Summary Sales' }),
            ],
          }) : null,
          jsxs('button', {
            type: 'button',
            onClick: () => setViewMode(viewMode === 'table' ? 'cards' : 'table'),
            className: 'h-9 px-3 flex items-center gap-1.5 border border-gray-300 rounded-[8px] bg-white hover:border-[#FF6900] text-xs font-black cursor-pointer',
            children: [
              viewMode === 'table' ? jsx(LayoutGrid, { size: 14, className: 'text-[#FF6900]' }) : jsx(List, { size: 14, className: 'text-[#FF6900]' }),
              jsx('span', { children: viewMode === 'table' ? (c ? 'بطاقات' : 'Cards') : (c ? 'جدول' : 'Table') }),
            ],
          }),
        ],
      }),
    ],
  });
}

function PaginationBar({ lang, total, page, setPage, pageSize, setPageSize }) {
  const c = lang === 'ar';
  const pages = Math.max(1, Math.ceil(total / (pageSize === 999999 ? total || 1 : pageSize)));
  const start = total === 0 ? 0 : (page - 1) * (pageSize === 999999 ? total : pageSize) + 1;
  const end = pageSize === 999999 ? total : Math.min(page * pageSize, total);
  return jsxs('div', {
    className: 'flex flex-col sm:flex-row items-center justify-between gap-3 px-3 py-2 bg-slate-50 border-t border-gray-200 text-xs font-bold text-slate-600',
    children: [
      jsx('span', { children: c ? `عرض ${start} - ${end} من ${total} سجل` : `Showing ${start} - ${end} of ${total} records` }),
      jsxs('div', {
        className: 'flex items-center gap-1.5',
        children: [
          jsx('button', { type: 'button', disabled: page <= 1, onClick: () => setPage((p) => Math.max(1, p - 1)), className: 'w-7 h-7 flex items-center justify-center rounded-[5px] border border-gray-300 disabled:opacity-40 bg-white cursor-pointer', title: c ? 'الصفحة السابقة' : 'Previous page', children: c ? jsx(ChevronLeft, { size: 14 }) : jsx(ChevronRight, { size: 14 }) }),
          jsx('button', { type: 'button', className: 'w-7 h-7 rounded-[5px] font-mono font-bold text-xs flex items-center justify-center border bg-[#0a1945] text-white border-[#0a1945]', children: page }),
          jsx('button', { type: 'button', disabled: page >= pages, onClick: () => setPage((p) => Math.min(pages, p + 1)), className: 'w-7 h-7 flex items-center justify-center rounded-[5px] border border-gray-300 disabled:opacity-40 bg-white cursor-pointer', title: c ? 'الصفحة التالية' : 'Next page', children: c ? jsx(ChevronRight, { size: 14 }) : jsx(ChevronLeft, { size: 14 }) }),
        ],
      }),
      jsxs('div', {
        className: 'flex items-center gap-2',
        children: [
          jsx('span', { children: c ? 'عدد السطور:' : 'Rows:' }),
          jsxs('select', {
            value: pageSize,
            onChange: (e) => { setPageSize(Number(e.target.value)); setPage(1); },
            className: 'h-[28px] px-2.5 bg-white border border-gray-300 rounded-[5px] text-xs font-bold cursor-pointer',
            children: [
              jsx('option', { value: 20, children: '20' }),
              jsx('option', { value: 50, children: '50' }),
              jsx('option', { value: 100, children: '100' }),
              jsx('option', { value: 999999, children: c ? 'الكل' : 'All' }),
            ],
          }),
        ],
      }),
    ],
  });
}

function DetailedSalesReportView({ lang, params }) {
  const c = lang === 'ar';
  const [search, setSearch] = React.useState('');
  const [viewMode, setViewMode] = React.useState('table');
  const [salesMode, setSalesMode] = React.useState((params && params.salesMode) || 'detailed');
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(20);

  const rows = React.useMemo(() => {
    let list = DETAILED_SALES_ROWS.slice();
    if (params && params.filterByInvoiceNo && params.specificInvoiceNo) {
      list = list.filter((r) => String(r.invoiceNo).includes(params.specificInvoiceNo));
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((r) => r.invoiceNo.includes(q) || r.seller.includes(q) || r.barcode.includes(q) || r.modelName.toLowerCase().includes(q) || r.branch.includes(q));
    }
    return list;
  }, [params, search]);

  const salesQty = rows.filter((r) => !r.isReturn).reduce((a, r) => a + r.qty, 0);
  const salesAmt = rows.filter((r) => !r.isReturn).reduce((a, r) => a + r.totalSell, 0);
  const retQty = rows.filter((r) => r.isReturn).reduce((a, r) => a + r.qty, 0);
  const retAmt = rows.filter((r) => r.isReturn).reduce((a, r) => a + r.totalSell, 0);
  const pageRows = pageSize === 999999 ? rows : rows.slice((page - 1) * pageSize, page * pageSize);

  const summaryRows = React.useMemo(() => {
    const map = {};
    rows.forEach((r) => {
      const key = r.seller;
      if (!map[key]) map[key] = { id: key, empName: key, salesQty: 0, salesSell: 0, returnQty: 0, returnSell: 0 };
      if (r.isReturn) { map[key].returnQty += r.qty; map[key].returnSell += r.totalSell; }
      else { map[key].salesQty += r.qty; map[key].salesSell += r.totalSell; }
    });
    return Object.values(map).map((r) => ({ ...r, netQty: r.salesQty - r.returnQty, netSell: r.salesSell - r.returnSell }));
  }, [rows]);

  return jsxs('div', {
    className: 'space-y-3',
    children: [
      jsxs('div', {
        className: 'grid grid-cols-1 sm:grid-cols-3 gap-2.5',
        children: [
          jsxs('div', { className: 'bg-sky-50 border border-sky-200 rounded-[8px] p-3', children: [
            jsxs('div', { className: 'flex items-center justify-between mb-1', children: [jsx('span', { className: 'text-[11px] font-bold text-sky-800', children: c ? 'إجمالي مبيعات' : 'Total Sales' }), jsx(ArrowUpRight, { size: 14, className: 'text-sky-600' })] }),
            jsxs('div', { className: 'flex items-baseline gap-3', children: [jsxs('span', { className: 'text-lg font-black font-mono text-sky-900', children: [salesQty, ' ', jsx('span', { className: 'text-[10px] font-bold', children: c ? 'كمية' : 'qty' })] }), jsxs('span', { className: 'text-sm font-black font-mono text-sky-700', children: [salesAmt.toLocaleString(), ' ', c ? 'ج.م' : 'EGP'] })] }),
          ] }),
          jsxs('div', { className: 'bg-rose-50 border border-rose-200 rounded-[8px] p-3', children: [
            jsxs('div', { className: 'flex items-center justify-between mb-1', children: [jsx('span', { className: 'text-[11px] font-bold text-rose-800', children: c ? 'إجمالي مرتد مبيعات' : 'Total Returns' }), jsx(ArrowDownRight, { size: 14, className: 'text-rose-600' })] }),
            jsxs('div', { className: 'flex items-baseline gap-3', children: [jsxs('span', { className: 'text-lg font-black font-mono text-rose-900', children: [retQty, ' ', jsx('span', { className: 'text-[10px] font-bold', children: c ? 'كمية' : 'qty' })] }), jsxs('span', { className: 'text-sm font-black font-mono text-rose-700', children: [retAmt.toLocaleString(), ' ', c ? 'ج.م' : 'EGP'] })] }),
          ] }),
          jsxs('div', { className: 'bg-emerald-50 border border-emerald-200 rounded-[8px] p-3', children: [
            jsxs('div', { className: 'flex items-center justify-between mb-1', children: [jsx('span', { className: 'text-[11px] font-bold text-emerald-800', children: c ? 'صافي المبيعات' : 'Net Sales' }), jsx(Check, { size: 14, className: 'text-emerald-600' })] }),
            jsxs('div', { className: 'flex items-baseline gap-3', children: [jsxs('span', { className: 'text-lg font-black font-mono text-emerald-900', children: [salesQty - retQty, ' ', jsx('span', { className: 'text-[10px] font-bold', children: c ? 'كمية' : 'qty' })] }), jsxs('span', { className: 'text-sm font-black font-mono text-emerald-700', children: [(salesAmt - retAmt).toLocaleString(), ' ', c ? 'ج.م' : 'EGP'] })] }),
          ] }),
        ],
      }),
      jsx(ReportToolbar, { lang, search, setSearch, viewMode, setViewMode, salesMode, setSalesMode, showSalesMode: true }),
      jsxs('div', {
        className: 'bg-white border border-gray-300 rounded-[8px] overflow-hidden shadow-xs',
        children: [
          salesMode === 'summary'
            ? jsx(GenericStaffTableReportInner, {
                lang, columns: [
                  { key: 'empName', ar: 'اسم الموظف', en: 'Staff Name', bold: true },
                  { key: 'salesQty', ar: 'إجمالي مبيعات - كمية', en: 'Sales - Qty', mono: true },
                  { key: 'salesSell', ar: 'إجمالي مبيعات - سعر بيع', en: 'Sales - Sell', mono: true },
                  { key: 'returnQty', ar: 'إجمالي مرتد - كمية', en: 'Return - Qty', mono: true },
                  { key: 'returnSell', ar: 'إجمالي مرتد - سعر بيع', en: 'Return - Sell', mono: true },
                  { key: 'netQty', ar: 'صافي المبيعات - كمية', en: 'Net - Qty', mono: true },
                  { key: 'netSell', ar: 'صافي المبيعات - سعر بيع', en: 'Net - Sell', mono: true, bold: true },
                ], rows: summaryRows, embedded: true,
              })
            : viewMode === 'table'
              ? jsx('div', {
                  className: 'overflow-x-auto',
                  children: jsxs('table', {
                    className: 'w-full text-xs text-right rtl:text-right min-w-[900px]',
                    children: [
                      jsx('thead', { children: jsxs('tr', { className: 'bg-[#f97316] text-white font-black', children: [
                        jsx('th', { className: 'py-2.5 px-3', children: c ? 'التاريخ' : 'Date' }),
                        jsx('th', { className: 'py-2.5 px-3', children: c ? 'الفرع' : 'Branch' }),
                        jsx('th', { className: 'py-2.5 px-3', children: c ? 'رقم الفاتورة' : 'Invoice No' }),
                        jsx('th', { className: 'py-2.5 px-3', children: c ? 'البائع' : 'Seller' }),
                        jsx('th', { className: 'py-2.5 px-3', children: c ? 'باركود الصنف' : 'Barcode' }),
                        jsx('th', { className: 'py-2.5 px-3', children: c ? 'موديل + اسم الصنف' : 'Model & Item' }),
                        jsx('th', { className: 'py-2.5 px-3', children: c ? 'الكمية' : 'Qty' }),
                        jsx('th', { className: 'py-2.5 px-3', children: c ? 'سعر البيع' : 'Sell Price' }),
                        jsx('th', { className: 'py-2.5 px-3', children: c ? 'إجمالي السعر' : 'Total' }),
                        jsx('th', { className: 'py-2.5 px-3', children: c ? 'نوع الحركة' : 'Type' }),
                      ] }) }),
                      jsx('tbody', { className: 'divide-y divide-gray-100', children: pageRows.length === 0
                        ? jsx('tr', { children: jsx('td', { colSpan: 10, className: 'py-10 text-center text-slate-400', children: c ? 'لا توجد حركات مطابقة' : 'No matching movements' }) })
                        : pageRows.map((r) => jsxs('tr', { className: 'hover:bg-slate-50/70', children: [
                          jsx('td', { className: 'py-2 px-3 font-mono', children: r.date }),
                          jsx('td', { className: 'py-2 px-3 font-bold', children: r.branch }),
                          jsx('td', { className: 'py-2 px-3 font-mono font-black text-orange-600', children: r.invoiceNo }),
                          jsx('td', { className: 'py-2 px-3 font-bold', children: r.seller }),
                          jsx('td', { className: 'py-2 px-3 font-mono text-slate-500', children: r.barcode }),
                          jsx('td', { className: 'py-2 px-3 font-bold text-slate-800', children: r.modelName }),
                          jsx('td', { className: cn('py-2 px-3 font-mono font-black', r.isReturn ? 'text-rose-600' : 'text-slate-800'), children: r.isReturn ? -r.qty : r.qty }),
                          jsx('td', { className: 'py-2 px-3 font-mono', children: r.sellPrice.toLocaleString() }),
                          jsx('td', { className: cn('py-2 px-3 font-mono font-black', r.isReturn ? 'text-rose-600' : 'text-emerald-700'), children: (r.isReturn ? -r.totalSell : r.totalSell).toLocaleString() }),
                          jsx('td', { className: 'py-2 px-3', children: jsx('span', { className: cn('px-2 py-0.5 rounded-full text-[10px] font-black border', r.isReturn ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'), children: r.isReturn ? (c ? 'مرتد مبيعات' : 'Sales Return') : (c ? 'فاتورة بيع' : 'Sale Invoice') }) }),
                        ] }, r.id)) }),
                    ],
                  }),
                })
              : jsx('div', { className: 'p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3', children: pageRows.map((r) => jsxs('div', { className: 'border border-gray-300 rounded-[8px] p-3 bg-white space-y-1.5', children: [
                  jsxs('div', { className: 'flex justify-between', children: [jsx('span', { className: 'font-mono font-black text-orange-600', children: r.invoiceNo }), jsx('span', { className: 'text-[10px] font-mono text-slate-500', children: r.date })] }),
                  jsx('div', { className: 'text-xs font-black text-slate-800', children: r.modelName }),
                  jsx('div', { className: 'text-[11px] text-slate-500', children: r.seller }),
                  jsxs('div', { className: 'flex justify-between pt-1 border-t border-gray-100', children: [
                    jsx('span', { className: 'text-[10px] text-slate-400', children: c ? 'إجمالي السعر:' : 'Total:' }),
                    jsxs('span', { className: cn('font-mono font-black text-sm', r.isReturn ? 'text-red-700' : 'text-emerald-700'), children: [r.isReturn ? `-${r.totalSell.toLocaleString()}` : r.totalSell.toLocaleString(), ' ', c ? 'ج.م' : 'EGP'] }),
                  ] }),
                ] }, r.id)) }),
          salesMode !== 'summary' ? jsx(PaginationBar, { lang, total: rows.length, page, setPage, pageSize, setPageSize }) : null,
        ],
      }),
    ],
  });
}

function GenericStaffTableReportInner({ lang, columns, rows, embedded }) {
  const c = lang === 'ar';
  return jsx('div', {
    className: 'overflow-x-auto',
    children: jsxs('table', {
      className: 'w-full text-xs text-right rtl:text-right min-w-[720px]',
      children: [
        jsx('thead', { children: jsx('tr', { className: 'bg-[#f97316] text-white font-black', children: columns.map((col) => jsx('th', { className: 'py-2.5 px-3 whitespace-nowrap', children: c ? col.ar : col.en }, col.key)) }) }),
        jsx('tbody', {
          className: 'divide-y divide-gray-100',
          children: rows.length === 0
            ? jsx('tr', { children: jsx('td', { colSpan: columns.length, className: 'py-10 text-center text-slate-400', children: c ? 'لا توجد سجلات مطابقة' : 'No matching records' }) })
            : rows.map((row, idx) => jsx('tr', {
                className: 'hover:bg-slate-50/70',
                children: columns.map((col) => jsx('td', {
                  className: cn('py-2 px-3', col.mono && 'font-mono', col.bold && 'font-black'),
                  children: typeof row[col.key] === 'number' ? row[col.key].toLocaleString() : (row[col.key] ?? '—'),
                }, col.key)),
              }, row.id || idx)),
        }),
      ],
    }),
  });
}

function GenericStaffTableReport({ lang, columns, rows }) {
  const c = lang === 'ar';
  const [search, setSearch] = React.useState('');
  const [viewMode, setViewMode] = React.useState('table');
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(20);
  const filtered = React.useMemo(() => {
    if (!search.trim()) return rows;
    const q = search.toLowerCase();
    return rows.filter((r) => Object.values(r).some((v) => String(v ?? '').toLowerCase().includes(q)));
  }, [rows, search]);
  const pageRows = pageSize === 999999 ? filtered : filtered.slice((page - 1) * pageSize, page * pageSize);
  return jsxs('div', {
    className: 'space-y-3',
    children: [
      jsx(ReportToolbar, { lang, search, setSearch, viewMode, setViewMode, salesMode: 'detailed', setSalesMode: () => {}, showSalesMode: false }),
      jsxs('div', {
        className: 'bg-white border border-gray-300 rounded-[8px] overflow-hidden shadow-xs',
        children: [
          jsx(GenericStaffTableReportInner, { lang, columns, rows: pageRows }),
          jsx(PaginationBar, { lang, total: filtered.length, page, setPage, pageSize, setPageSize }),
        ],
      }),
    ],
  });
}

export function StaffReportsTab({
  lang = 'ar',
  staff = DEFAULT_STAFF,
  departments = DEFAULT_DEPTS,
  sections = DEFAULT_SECTIONS,
  initialReport = null,
} = {}) {
  const c = lang === 'ar';
  const [activeId, setActiveId] = React.useState(null);
  const [paramsOpen, setParamsOpen] = React.useState(false);
  const [pendingCard, setPendingCard] = React.useState(null);
  const [params, setParams] = React.useState(null);
  const [viewReady, setViewReady] = React.useState(false);

  React.useEffect(() => {
    if (!initialReport) return;
    const card = REPORT_CARDS.find((r) => r.id === initialReport);
    if (card) {
      setPendingCard(card);
      setParamsOpen(true);
    }
  }, [initialReport]);

  const activeCard = activeId ? REPORT_CARDS.find((r) => r.id === activeId) : null;

  const openCard = (card) => {
    setPendingCard(card);
    setParamsOpen(true);
  };

  const closeParams = () => {
    setParamsOpen(false);
    if (!viewReady) {
      setPendingCard(null);
      setActiveId(null);
    }
  };

  const submitParams = (p) => {
    setParams(p);
    setActiveId(pendingCard.id);
    setParamsOpen(false);
    setViewReady(true);
  };

  const cancelReport = () => {
    setActiveId(null);
    setParams(null);
    setPendingCard(null);
    setViewReady(false);
    setParamsOpen(false);
  };

  const commissionRows = staff.map((e, i) => {
    const sales = Math.round((e.baseSalary || 5000) * (2.2 + (i % 4) * 0.4));
    const purchase = Math.round(sales * 0.62);
    const rate = e.commRate || 2;
    return {
      id: e.id,
      branch: e.branch || (c ? 'الفرع الرئيسي' : 'Main Branch'),
      empId: e.id,
      name: c ? (e.nameAr || e.name) : e.name,
      salesConsumer: sales,
      salesPurchase: purchase,
      rate: `${rate}%`,
      commission: Math.round((sales * rate) / 100),
    };
  });

  const profileRows = staff.map((e) => ({
    id: e.id,
    empId: e.id,
    name: c ? (e.nameAr || e.name) : e.name,
    dept: (departments.find((d) => d.id === e.departmentId) || {})[c ? 'nameAr' : 'nameEn'] || '—',
    role: c ? (e.roleAr || e.role) : e.role,
    hireDate: e.hireDate || '—',
    baseSalary: e.baseSalary || 0,
    status: e.status === 'Inactive' ? (c ? 'غير نشط' : 'Inactive') : (c ? 'نشط' : 'Active'),
  }));

  const attendanceReviewRows = staff.map((e, i) => ({
    id: e.id,
    empId: e.id,
    name: c ? (e.nameAr || e.name) : e.name,
    dept: (departments.find((d) => d.id === e.departmentId) || {})[c ? 'nameAr' : 'nameEn'] || '—',
    present: 22 - (i % 4),
    absent: i % 3,
    leaves: i % 2,
  }));

  const payrollRows = staff.map((e) => {
    const base = e.baseSalary || 0;
    const allowances = Math.round(base * 0.12);
    const bonuses = Math.round(base * 0.05);
    const deductions = Math.round(base * 0.08);
    return {
      id: e.id,
      empId: e.id,
      name: c ? (e.nameAr || e.name) : e.name,
      dept: (departments.find((d) => d.id === e.departmentId) || {})[c ? 'nameAr' : 'nameEn'] || '—',
      base,
      allowances,
      bonuses,
      deductions,
      net: base + allowances + bonuses - deductions,
    };
  });

  const bonusRows = [
    { id: 'BN-101', date: '2026-11-02', type: c ? 'مكافأة' : 'Bonus', empId: 'EMP-001', name: c ? 'أحمد عبد الرحمن المنشاوي' : 'Ahmed Manshawy', amount: 500, branch: c ? 'فرع الممر' : 'Al-Mamar', reason: c ? 'تميز مبيعات نوفمبر' : 'Nov sales excellence' },
    { id: 'DD-88', date: '2026-11-10', type: c ? 'خصم / جزاء' : 'Deduction', empId: 'EMP-003', name: c ? 'كريم حسن' : 'Karim Hassan', amount: -150, branch: c ? 'الفرع الرئيسي' : 'Main', reason: c ? 'تأخير متكرر' : 'Repeated delay' },
  ];

  const attendanceRows = staff.map((e) => ({
    id: `att-${e.id}-1`,
    empId: e.id,
    name: c ? (e.nameAr || e.name) : e.name,
    date: '2026-11-10',
    p1In: '09:02',
    p1Out: '14:00',
    p2In: '16:00',
    p2Out: '21:05',
    total: c ? '10س 03د' : '10h 03m',
    branch: e.branch || (c ? 'الفرع الرئيسي' : 'Main'),
    device: 'Fingerprint - OK',
  }));

  const disbursalRows = [
    { id: 'DV-2201', empId: 'EMP-001', name: c ? 'أحمد عبد الرحمن المنشاوي' : 'Ahmed Manshawy', type: c ? 'راتب شهري' : 'Salary', safe: c ? 'الخزينة الرئيسية' : 'Main Safe', amount: 12000, date: '2026-11-01' },
    { id: 'DV-2208', empId: 'EMP-002', name: c ? 'سارة نبيل' : 'Sara Nabil', type: c ? 'سلفة نقدية' : 'Advance', safe: c ? 'خزينة فرع المسرح' : 'Theater Safe', amount: 1000, date: '2026-11-08' },
  ];

  const renderActive = () => {
    if (!activeId || !params) return null;
    if (activeId === 'detailed_sales') return jsx(DetailedSalesReportView, { lang, params });
    if (activeId === 'commission') return jsx(GenericStaffTableReport, {
      lang,
      columns: [
        { key: 'branch', ar: 'اسم الفرع', en: 'Branch' },
        { key: 'empId', ar: 'كود الموظف', en: 'Emp ID', mono: true },
        { key: 'name', ar: 'اسم الموظف', en: 'Staff Name', bold: true },
        { key: 'salesConsumer', ar: 'المبيعات بسعر مستهلك', en: 'Sales (Consumer)', mono: true },
        { key: 'salesPurchase', ar: 'المبيعات بسعر الشراء', en: 'Sales (Purchase)', mono: true },
        { key: 'rate', ar: 'نسبة العمولة', en: 'Commission Rate' },
        { key: 'commission', ar: 'قيمة العمولة المستحقة', en: 'Due Commission', mono: true, bold: true },
      ],
      rows: commissionRows,
    });
    if (activeId === 'profile') return jsx(GenericStaffTableReport, {
      lang,
      columns: [
        { key: 'empId', ar: 'كود الموظف', en: 'Emp ID', mono: true },
        { key: 'name', ar: 'اسم الموظف', en: 'Staff Name', bold: true },
        { key: 'dept', ar: 'الإدارة', en: 'Department' },
        { key: 'role', ar: 'المسمى الوظيفي', en: 'Job Title' },
        { key: 'hireDate', ar: 'تاريخ التعيين', en: 'Hire Date', mono: true },
        { key: 'baseSalary', ar: 'الراتب الأساسي', en: 'Base Salary', mono: true },
        { key: 'status', ar: 'الحالة', en: 'Status' },
      ],
      rows: profileRows,
    });
    if (activeId === 'attendance_review') return jsx(GenericStaffTableReport, {
      lang,
      columns: [
        { key: 'empId', ar: 'كود الموظف', en: 'Emp ID', mono: true },
        { key: 'name', ar: 'اسم الموظف', en: 'Name', bold: true },
        { key: 'dept', ar: 'الإدارة', en: 'Department' },
        { key: 'present', ar: 'حضور', en: 'Present', mono: true },
        { key: 'absent', ar: 'غياب', en: 'Absent', mono: true },
        { key: 'leaves', ar: 'إجازات', en: 'Leaves', mono: true },
      ],
      rows: attendanceReviewRows,
    });
    if (activeId === 'payroll') return jsx(GenericStaffTableReport, {
      lang,
      columns: [
        { key: 'empId', ar: 'كود الموظف', en: 'Emp ID', mono: true },
        { key: 'name', ar: 'اسم الموظف', en: 'Name', bold: true },
        { key: 'dept', ar: 'الإدارة', en: 'Department' },
        { key: 'base', ar: 'أساسي', en: 'Basic', mono: true },
        { key: 'allowances', ar: 'بدلات', en: 'Allowances', mono: true },
        { key: 'bonuses', ar: 'مكافآت', en: 'Bonuses', mono: true },
        { key: 'deductions', ar: 'خصومات', en: 'Deductions', mono: true },
        { key: 'net', ar: 'صافي', en: 'Net', mono: true, bold: true },
      ],
      rows: payrollRows,
    });
    if (activeId === 'bonus_deduct') return jsx(GenericStaffTableReport, {
      lang,
      columns: [
        { key: 'date', ar: 'التاريخ', en: 'Date', mono: true },
        { key: 'id', ar: 'رقم المستند', en: 'Doc No.', mono: true },
        { key: 'type', ar: 'النوع', en: 'Type' },
        { key: 'empId', ar: 'كود الموظف', en: 'Emp ID', mono: true },
        { key: 'name', ar: 'اسم الموظف', en: 'Staff Name', bold: true },
        { key: 'amount', ar: 'المبلغ', en: 'Amount', mono: true },
        { key: 'branch', ar: 'الفرع', en: 'Branch' },
        { key: 'reason', ar: 'السبب والبيان', en: 'Reason / Note' },
      ],
      rows: bonusRows,
    });
    if (activeId === 'attendance') return jsx(GenericStaffTableReport, {
      lang,
      columns: [
        { key: 'empId', ar: 'كود الموظف', en: 'Emp ID', mono: true },
        { key: 'name', ar: 'الموظف', en: 'Employee', bold: true },
        { key: 'date', ar: 'التاريخ', en: 'Date', mono: true },
        { key: 'p1In', ar: 'الفترة 1 - دخول', en: 'P1 In', mono: true },
        { key: 'p1Out', ar: 'الفترة 1 - خروج', en: 'P1 Out', mono: true },
        { key: 'p2In', ar: 'الفترة 2 - دخول', en: 'P2 In', mono: true },
        { key: 'p2Out', ar: 'الفترة 2 - خروج', en: 'P2 Out', mono: true },
        { key: 'total', ar: 'إجمالي الوقت', en: 'Total Time' },
        { key: 'branch', ar: 'الفرع', en: 'Branch' },
        { key: 'device', ar: 'الحال والوسيلة', en: 'Device / Status' },
      ],
      rows: attendanceRows,
    });
    if (activeId === 'disbursals') return jsx(GenericStaffTableReport, {
      lang,
      columns: [
        { key: 'id', ar: 'رقم الإذن', en: 'Voucher No.', mono: true },
        { key: 'empId', ar: 'كود الموظف', en: 'Emp ID', mono: true },
        { key: 'name', ar: 'الموظف', en: 'Employee', bold: true },
        { key: 'type', ar: 'نوع الصرف', en: 'Disbursal Type' },
        { key: 'safe', ar: 'الخزينة المنصرف منها', en: 'Safe Name' },
        { key: 'amount', ar: 'المبلغ المنصرف', en: 'Amount', mono: true },
        { key: 'date', ar: 'التاريخ', en: 'Date', mono: true },
      ],
      rows: disbursalRows,
    });
    return null;
  };

  return jsxs('div', {
    className: cn('space-y-6 flex-1', c ? 'rtl font-sans' : 'ltr font-sans'),
    dir: c ? 'rtl' : 'ltr',
    'data-staff-reports': 'studio',
    children: [
      jsx('div', {
        className: 'bg-white shadow-xs border border-gray-300 rounded-[8px] h-[76px] pt-[9px] pb-[9px] px-[12px] my-0 -mx-[8px]',
        children: jsxs('div', {
          className: 'flex items-center justify-between h-full gap-4',
          children: [
            jsxs('div', {
              className: 'space-y-0.5 overflow-hidden text-left rtl:text-right',
              children: [
                jsxs('h2', {
                  className: 'text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2 truncate',
                  children: [
                    jsx(FileBarChart2, { className: 'w-5 h-5 text-[#FF6900] shrink-0' }),
                    jsx('span', {
                      className: 'truncate',
                      children: activeCard ? (c ? activeCard.titleAr : activeCard.titleEn) : (c ? 'تقارير الموظفين' : 'Staff Reports'),
                    }),
                  ],
                }),
                jsx('p', {
                  className: 'text-[10px] sm:text-xs text-slate-500 truncate',
                  children: activeCard
                    ? (c ? activeCard.descAr : activeCard.descEn)
                    : (c ? 'التقارير والإحصائيات والتحليلات لملفات وحضور ومستحقات الموظفين' : 'Reports, statistics and analysis for staff records, attendance and payroll'),
                }),
              ],
            }),
            activeId ? jsxs('div', {
              className: 'flex flex-col items-stretch gap-1.5 shrink-0 min-w-[150px] h-[70px]',
              children: [
                jsxs('button', {
                  type: 'button',
                  onClick: cancelReport,
                  className: 'px-4 h-[32px] flex items-center justify-center gap-2 border border-red-200 text-red-500 bg-red-50/50 hover:bg-red-50 rounded-[8px] text-[12px] font-black transition cursor-pointer mt-[2px] -mb-[2px]',
                  children: [
                    jsx(ChevronLeft, { size: 14, strokeWidth: 2.5, className: c ? '' : 'rotate-180' }),
                    jsx('span', { className: 'whitespace-nowrap', children: c ? 'الغاء ورجوع' : 'Cancel & Return' }),
                  ],
                }),
                jsx('button', {
                  type: 'button',
                  onClick: () => { setPendingCard(activeCard); setParamsOpen(true); },
                  className: 'px-4 h-[32px] flex items-center justify-center bg-[#FF6900] text-white hover:bg-[#e05d00] rounded-[8px] text-[12px] font-black transition cursor-pointer shadow-sm -mt-[1px]',
                  children: jsx('span', { className: 'whitespace-nowrap', children: c ? 'عرض معاملات التقرير' : 'Report Parameters' }),
                }),
              ],
            }) : null,
          ],
        }),
      }),

      activeId && viewReady
        ? jsxs('div', {
            className: '-mx-[8px]',
            children: [
              jsx(ParamsBar, { lang, params, reportId: activeId }),
              renderActive(),
            ],
          })
        : jsx('div', {
            className: 'mt-6 flex-1 -mx-[8px] space-y-6',
            children: jsx('div', {
              className: 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4',
              children: REPORT_CARDS.map((h) => jsxs('button', {
                type: 'button',
                onClick: () => openCard(h),
                className: 'bg-white border border-gray-300 hover:border-[#FF6900] rounded-[8px] p-5 text-left rtl:text-right flex items-start gap-4 transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md hover:-translate-y-0.5 group relative h-full w-full',
                children: [
                  jsx('div', {
                    className: 'p-3.5 bg-orange-50 text-[#FF6900] rounded-[10px] shrink-0 group-hover:bg-[#FF6900] group-hover:text-white transition-colors duration-200',
                    children: jsx(h.icon, { size: 26 }),
                  }),
                  jsxs('div', {
                    className: 'space-y-1.5 flex-1 min-w-0',
                    children: [
                      jsx('h4', {
                        className: 'text-sm font-black text-[#0a1945] truncate group-hover:text-[#FF6900] transition-colors',
                        children: c ? h.titleAr : h.titleEn,
                      }),
                      jsx('p', {
                        className: 'text-[11px] text-slate-500 leading-relaxed whitespace-normal line-clamp-2',
                        children: c ? h.descAr : h.descEn,
                      }),
                    ],
                  }),
                ],
              }, h.id)),
            }),
          }),

      paramsOpen && pendingCard ? jsx(StaffReportParamsModal, {
        lang,
        report: pendingCard,
        departments,
        sections,
        staff,
        initialParams: params,
        onClose: closeParams,
        onSubmit: submitParams,
      }) : null,
    ],
  });
}

export default StaffReportsTab;
