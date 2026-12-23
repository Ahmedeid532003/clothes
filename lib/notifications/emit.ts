import { pushSystemAlert, type SystemAlertKind } from '@/lib/notifications/system-alerts';

/** Fire a header notification from any module / canvas. */
export function emitSystemAlert(input: {
  kind: SystemAlertKind;
  titleAr: string;
  titleEn: string;
  hrefTab?: string;
  id?: string;
}) {
  pushSystemAlert(input);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('mahaly:system-alert', { detail: input }));
  }
}

export function emitSaleAlert(invoiceNo: string) {
  emitSystemAlert({
    kind: 'sales',
    id: `sale-${invoiceNo}`,
    titleAr: `تم تسجيل فاتورة مبيعات جديدة #${invoiceNo}`,
    titleEn: `New sales invoice registered #${invoiceNo}`,
    hrefTab: 'sales',
  });
}

export function emitPurchaseAlert(docNo: string) {
  emitSystemAlert({
    kind: 'purchase',
    id: `purchase-${docNo}`,
    titleAr: `طلب شراء جديد يحتاج موافقة · ${docNo}`,
    titleEn: `New purchase request needs approval · ${docNo}`,
    hrefTab: 'purchases',
  });
}

export function emitWarehouseAlert(messageAr: string, messageEn: string, code?: string) {
  emitSystemAlert({
    kind: 'warehouse',
    id: code ? `wh-${code}` : undefined,
    titleAr: messageAr,
    titleEn: messageEn,
    hrefTab: 'products',
  });
}

export function emitPayrollAlert(periodLabel: string, branchName?: string) {
  const branch = branchName ? (branchName.startsWith('فرع') ? branchName : `فرع ${branchName}`) : '';
  emitSystemAlert({
    kind: 'payroll',
    id: `payroll-${periodLabel}-${branchName || 'all'}`,
    titleAr: `تم صرف كشوف مرتبات ${periodLabel}${branch ? ` ل${branch}` : ''}`,
    titleEn: `Payroll sheets for ${periodLabel} have been disbursed${branchName ? ` (${branchName})` : ''}`,
    hrefTab: 'payroll',
  });
}
