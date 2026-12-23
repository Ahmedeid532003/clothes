/** Data lists read oldest at the top and newest at the bottom. */

const DATE_KEYS = [
  'created_at',
  'createdAt',
  'invoice_date',
  'invoiceDate',
  'voucher_date',
  'entry_date',
  'movement_date',
  'transaction_date',
  'transfer_date',
  'payment_date',
  'bonus_date',
  'deduction_date',
  'advance_date',
  'work_date',
  'period_date',
  'opened_at',
  'report_date',
  'txn_date',
  'sale_date',
  'hire_date',
  'date',
] as const;

const SKIP_PATH = /\/(dashboard|control-panel|reports\/best|seller-reports)/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function isStructuralRow(row: Record<string, unknown>): boolean {
  return (
    'tree_path' in row ||
    'line_order' in row ||
    Array.isArray(row.children)
  );
}

function dateValue(row: Record<string, unknown>, key: string): string {
  const raw = row[key];
  if (raw == null || raw === '') return '';
  return String(raw);
}

function pickDateKey(rows: Record<string, unknown>[]): string | null {
  for (const key of DATE_KEYS) {
    const filled = rows.filter((row) => dateValue(row, key)).length;
    if (filled >= Math.ceil(rows.length * 0.6)) return key;
  }
  return null;
}

export function orderOldestFirst<T>(rows: T[]): T[] {
  if (!Array.isArray(rows) || rows.length < 2) return rows;
  if (!rows.every(isRecord)) return rows;
  if (rows.some(isStructuralRow)) return rows;
  const key = pickDateKey(rows);
  if (!key) return rows;
  return rows
    .map((row, index) => ({ row, index }))
    .sort((a, b) => {
      const av = dateValue(a.row, key);
      const bv = dateValue(b.row, key);
      if (av < bv) return -1;
      if (av > bv) return 1;
      const aid = String(a.row.id ?? a.row.code ?? '');
      const bid = String(b.row.id ?? b.row.code ?? '');
      if (aid && bid && aid !== bid) return aid < bid ? -1 : 1;
      return a.index - b.index;
    })
    .map((item) => item.row);
}

export function orderApiPayload<T>(path: string, payload: T): T {
  if (SKIP_PATH.test(path)) return payload;
  if (Array.isArray(payload)) return orderOldestFirst(payload) as T;
  if (isRecord(payload) && Array.isArray(payload.results)) {
    return { ...payload, results: orderOldestFirst(payload.results) };
  }
  return payload;
}
