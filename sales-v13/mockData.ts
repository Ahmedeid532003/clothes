export type Seller = {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  branchAr: string;
  branchEn: string;
};

export type SalesProduct = {
  id: string;
  code: string;
  barcode: string;
  model: string;
  nameAr: string;
  nameEn: string;
  size: string;
  colorAr: string;
  colorEn: string;
  sellPrice: number;
  stock: number;
};

export type SalesInvoice = {
  id: string;
  invoiceNo: string;
  date: string;
  customerName: string;
  sellerName: string;
  total: number;
  paid: number;
  remaining: number;
  status: 'paid' | 'partial' | 'credit';
  branch: string;
};

export type SalesReturn = {
  id: string;
  returnNo: string;
  invoiceRef: string;
  date: string;
  customerName: string;
  amount: number;
  status: 'completed' | 'pending' | 'cancelled';
};

export type SalesQuotation = {
  id: string;
  quotationNo: string;
  date: string;
  customerName: string;
  total: number;
  validUntil: string;
  status: 'draft' | 'sent' | 'accepted';
};

export type SalesReservation = {
  id: string;
  reservationNo: string;
  date: string;
  customerName: string;
  itemsCount: number;
  deposit: number;
  status: 'reserved' | 'fulfilled' | 'cancelled';
};

export type TaxInvoice = {
  id: string;
  taxInvoiceNo: string;
  date: string;
  customerName: string;
  taxNumber: string;
  total: number;
  taxAmount: number;
  status: 'submitted' | 'accepted' | 'rejected' | 'draft';
};

export type CustomerOption = {
  id: string;
  nameAr: string;
  nameEn: string;
  phone: string;
};

export const SELLERS: Seller[]  = [];

export const SALES_PRODUCTS: SalesProduct[]  = [];

export const CUSTOMERS: CustomerOption[]  = [];

export const BRANCHES = [
  { id: 'main', nameAr: 'الفرع الرئيسي', nameEn: 'Main Branch' },
];

export const initialSalesInvoices: SalesInvoice[]  = [];

export const initialSalesReturns: SalesReturn[]  = [];

export const initialQuotations: SalesQuotation[]  = [];

export const initialReservations: SalesReservation[]  = [];

export const initialTaxInvoices: TaxInvoice[]  = [];
