/** Studio seed suppliers — emptied for fresh tenant data. */
export type SupplierItem = {
  id: string;
  code: string;
  name: string;
  type: string;
  phone: string;
  whatsapp?: string;
  city?: string;
  address?: string;
  balance?: number;
  status?: string;
  [key: string]: any;
};

export const initialSuppliers: SupplierItem[] = [];
