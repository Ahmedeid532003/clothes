import { apiFetch } from './client';

export type ShippingCompanyDto = {
  id: string;
  code: string;
  name_ar: string;
  name_en: string;
  phone: string;
  contact_person: string;
  coverage: string;
  address: string;
  notes: string;
  sell_price: string;
  is_active: boolean;
};

export const shippingCompaniesApi = {
  list: (activeOnly = false) =>
    apiFetch<ShippingCompanyDto[]>(
      `/purchases/shipping-companies/${activeOnly ? '?active=1' : ''}`,
    ),
  create: (body: Record<string, unknown>) =>
    apiFetch<ShippingCompanyDto>('/purchases/shipping-companies/', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  update: (id: string, body: Record<string, unknown>) =>
    apiFetch<ShippingCompanyDto>(`/purchases/shipping-companies/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  remove: (id: string) =>
    apiFetch<void>(`/purchases/shipping-companies/${id}/`, { method: 'DELETE' }),
};
