import { apiFetch } from './client';
import { cacheKey, cachedGet, invalidateApiCache } from './request-cache';

export type BranchDto = {
  id: string;
  code: string;
  name_ar: string;
  name_en: string;
  image_url: string | null;
  is_sale_outlet?: boolean;
  sale_warehouse_id?: string | null;
  sale_warehouse_name?: string | null;
  is_active: boolean;
  address?: string;
};

export async function fetchBranches(): Promise<BranchDto[]> {
  return cachedGet(
    cacheKey('/organization/branches/'),
    () => apiFetch<BranchDto[]>('/organization/branches/'),
    300_000,
  );
}

export async function createBranch(input: {
  name_ar: string;
  name_en?: string;
  code?: string;
  address?: string;
}): Promise<BranchDto> {
  const row = await apiFetch<BranchDto>('/organization/branches/', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  invalidateApiCache('/organization/branches/');
  return row;
}

export async function updateBranch(
  id: string,
  input: {
    name_ar?: string;
    name_en?: string;
    code?: string;
    address?: string;
  },
): Promise<BranchDto> {
  const row = await apiFetch<BranchDto>(`/organization/branches/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
  invalidateApiCache('/organization/branches/');
  return row;
}

export async function deleteBranch(id: string): Promise<void> {
  await apiFetch<void>(`/organization/branches/${id}/`, { method: 'DELETE' });
  invalidateApiCache('/organization/branches/');
}
