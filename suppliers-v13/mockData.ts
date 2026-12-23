export interface Product {
  id: string;
  code: string;
  name: string;
  category: string;
  qty: number;
  costPrice: number;
  sellPrice: number;
  status: 'In Stock' | 'Low Stock' | 'Out of Stock';
  initialQty?: number;
  reorderSalePercent?: number;
}

export interface SaleInvoice {
  invoiceNo: string;
  customer: string;
  date: string;
  itemsCount: number;
  totalAmount: number;
  paymentMethod: string;
  status: 'Paid' | 'Refunded' | 'Pending';
  details?: { productName: string; qty: number; price: number }[];
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  email: string;
  performance: string;
  clockStatus: 'Checked-In' | 'Absent';
}

export interface RecentActivity {
  id: number;
  type: 'invoice' | 'product' | 'customer' | 'expense';
  titleEn: string;
  titleAr: string;
  descEn: string;
  descAr: string;
  timeEn: string;
  timeAr: string;
}

export const initialProducts: Product[]  = [];

export const initialCompositeItems: any[]  = [];

export const initialBundledItems: any[]  = [];

export const initialInvoices: SaleInvoice[]  = [];

export const initialEmployees: Employee[]  = [];

export const initialActivities: RecentActivity[]  = [];

export const initialCustomers: any[]  = [];

export const translations = {
  en: {
    dashboard: "Dashboard",
    home: "Home",
    inventory: "Product Management",
    sales: "Sales",
    purchases: "Purchases",
    employees: "Employees",
    accounts: "Accounts",
    reports: "Reports",
    suppliers: "Suppliers",
    customers: "Customers",
    settings: "Settings",
    totalSales: "Total Sales",
    orders: "Orders",
    products: "Products",
    activeCustomers: "Active Customers",
    quickActions: "Quick Actions",
    mostUsed: "Most commonly used actions",
    addNewProduct: "Add New Product",
    addProductDesc: "Add a product to inventory",
    newSale: "New Sale",
    createSaleDesc: "Create a new sales invoice",
    addCustomer: "Add Customer",
    newCustomerDesc: "Add a new customer",
    start: "Start",
    recentActivity: "Recent Activity",
    salesThisMonth: "Sales This Month",
    fromLastMonth: "from last month",
    sinceLastHour: "since last hour",
    adminUser: "Admin User",
    emptySearch: "No items found",
    search: "Search...",
    // Form fields & lists
    productName: "Product Name",
    category: "Category",
    qty: "Stock Quantity",
    costPrice: "Cost Price ($)",
    sellPrice: "Selling Price ($)",
    sku: "SKU / Code",
    save: "Save",
    cancel: "Cancel",
    customerName: "Customer Name",
    phone: "Phone Number",
    email: "Email Address",
    address: "Location Address",
    selectProduct: "Select Product",
    price: "Price",
    total: "Total",
    items: "Items",
    add: "Add",
    pay: "Complete Sale",
    cash: "Cash",
    card: "Card",
    payment: "Payment Method",
    // Table components
    action: "Action",
    status: "Status",
    addSuccess: "Successfully Saved!",
    productCode: "Product Code",
    stock: "Stock",
    allCategories: "All Categories",
    allStat: "Overall",
    invoiceNo: "Invoice No",
    date: "Date",
    totalAmount: "Total Amount ($)",
    paymentMethod: "Payment Method",
    // Additional views
    homeWelcome: "Welcome to Ma7aly Retail ERP",
    homeMessage: "Manage retail sales invoices, items inventory, employee timetables, and analytical reports in real-time.",
    dailyGoals: "Daily Target Progress",
    systemStatus: "System Pulse",
    purchasesTitle: "Supplier Purchases Ledger",
    purchaseDesc: "Track supplier orders, raw material costs, and incoming warehouse shipments.",
    addPurchase: "New Purchase Order",
    supplierName: "Supplier Name",
    purchaseCost: "Total Order Cost ($)",
    employeesTitle: "Employee Directory & Shift Management",
    employeePerformance: "Performance Score",
    clockAction: "Toggle Attendance",
    accountsTitle: "Business Accounts & Corporate Treasury",
    treasuryCash: "Treasury Cash Box",
    bankBalance: "Corporate Bank Account",
    dailyExpenses: "Operating Expenses (Today)",
    addExpense: "Log Operating Expense",
    expenseName: "Expense Description",
    expenseAmount: "Expense Amount ($)",
    reportsTitle: "Real-time Operations Analytics",
    categoriesShare: "Inventory Level Share By Category",
    topProducts: "Best Performing Products",
    profitEstimated: "Estimated Profit Report ($)",
    currency: "$",
    invoiceDetails: "Detailed Invoice Receipt",
    close: "Close Window"
  },
  ar: {
    dashboard: "لوحة التحكم",
    home: "الرئيسية",
    inventory: "إدارة المنتجات",
    sales: "المبيعات",
    purchases: "المشتريات",
    employees: "الموظفين",
    accounts: "الحسابات",
    reports: "التقارير",
    suppliers: "الموردين",
    customers: "العملاء",
    settings: "الإعدادات",
    totalSales: "إجمالي المبيعات",
    orders: "الطلبات",
    products: "المنتجات بالمخزن",
    activeCustomers: "العملاء النشطين",
    quickActions: "إجراءات سريعة",
    mostUsed: "العمليات الأكثر استخدامًا حاليًا بالسيستم",
    addNewProduct: "إضافة منتج",
    addProductDesc: "إضافة منتج جديد وتعبئة رصيد مخزونه",
    newSale: "فاتورة بيع",
    createSaleDesc: "إنشاء فاتورة مبيعات جديدة لعميل",
    addCustomer: "تسجيل عميل",
    newCustomerDesc: "إضافة عميل جديد بقاعدة البيانات",
    start: "ابدأ الآن",
    recentActivity: "أحدث العمليات بالسيستم",
    salesThisMonth: "مبيعات الشهر الحالي",
    fromLastMonth: "مقارنة بالشهر الماضي",
    sinceLastHour: "منذ الساعة الماضية",
    adminUser: "المشرف العام",
    emptySearch: "لا توجد أية نتائج للبحث",
    search: "بحث وسحب بيانات...",
    // Form fields & lists
    productName: "اسم المنتج",
    category: "الفئة / القسم",
    qty: "الكمية المتاحة",
    costPrice: "سعر التكلفة ($)",
    sellPrice: "سعر البيع للجمهور ($)",
    sku: "باركود المنتج / SKU",
    save: "حفظ البيانات",
    cancel: "إلغاء الأمر",
    customerName: "اسم العميل",
    phone: "رقم الجوال",
    email: "البريد الإلكتروني",
    address: "العنوان الحالي",
    selectProduct: "اختر المنتج من القائمة",
    price: "السعر",
    total: "الإجمالي",
    items: "المنتجات المدرجة",
    add: "إضافة",
    pay: "إتمام واعتماد الفاتورة",
    cash: "كاش / نقدي",
    card: "بطاقة دفع فيزا/ماستر",
    payment: "طريقة الدفع",
    // Table components
    action: "الإجراء الحالي",
    status: "حالة العنصر",
    addSuccess: "تم حفظ البيانات بنجاح!",
    productCode: "كود المنتج",
    stock: "الرصيد",
    allCategories: "جميع الفئات والرتب",
    allStat: "الإجمالي العام",
    invoiceNo: "رقم الفاتورة",
    date: "تاريخ العملية",
    totalAmount: "القيمة الإجمالية ($)",
    paymentMethod: "وسيلة السداد",
    // Additional views
    homeWelcome: "مرحباً بك في نظام محلي لإدارة التجزئة",
    homeMessage: "التحكم الكامل ومتابعة فواتيرك، مستويات مخزونك، ورديات الموظفين، والتقارير الحسابية في شاشة واحدة متكاملة.",
    dailyGoals: "تقدم الهدف اليومي للمبيعات",
    systemStatus: "نبض واستقرار خوادم النظام",
    purchasesTitle: "سجل فواتير المشتريات من الموردين",
    purchaseDesc: "متابعة طلبات التوريد، تكلفة الخامات، والمخزونات الواردة إلى شاحنات المخازن.",
    addPurchase: "أمر توريد جديد",
    supplierName: "اسم الشركة الموردة",
    purchaseCost: "تكلفة الشحنة الإجمالية ($)",
    employeesTitle: "دليل الموظفين وإثبات الحضور والوردية",
    employeePerformance: "معدل الإنجاز والنشاط",
    clockAction: "تسجيل حضور / انصراف",
    accountsTitle: "شؤون الحسابات وخزينة المنشأة",
    treasuryCash: "رصيد الخزينة الفرعية (كاش)",
    bankBalance: "الحساب البنكي للشركة (Visa)",
    dailyExpenses: "المصاريف التشغيلية (اليوم)",
    addExpense: "تسجيل مصاريف تشغيلية",
    expenseName: "بيان المصروف بالتفصيل",
    expenseAmount: "قيمة المصروف ($)",
    reportsTitle: "تقارير وتحليلات العمليات التفاعلية",
    categoriesShare: "مستوى توزع البضاعة حسب الفئة",
    topProducts: "المنتجات الأكثر مبيعاً وتحقيقاً للربح",
    profitEstimated: "التقرير التقديري للأرباح الصافية ($)",
    currency: "دولار",
    invoiceDetails: "تفاصيل فاتورة البيع والعميل",
    close: "إغلاق النافذة"
  }
};
