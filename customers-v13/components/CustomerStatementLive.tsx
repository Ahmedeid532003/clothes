import React from 'react';
import { fetchCustomerAccountStatement, type CustomerStatementRow } from '@/lib/api/customers';

type Props = {
  lang: string;
  customer: { id?: string; apiId?: string; code?: string; name?: string } | null;
};

function money(v: unknown) {
  const n = Number(v);
  if (!Number.isFinite(n) || n === 0) return '—';
  return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function CustomerStatementLive({ lang, customer }: Props) {
  const isAr = lang === 'ar';
  const [rows, setRows] = React.useState<CustomerStatementRow[]>([]);
  const [summary, setSummary] = React.useState<Record<string, string> | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    let cancelled = false;
    const key = String(customer?.apiId || customer?.id || customer?.code || '');
    if (!key) {
      setRows([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    fetchCustomerAccountStatement({ customer: key, view: 'detailed' })
      .then((data) => {
        if (cancelled) return;
        setRows(Array.isArray(data?.rows) ? data.rows : []);
        setSummary((data?.summary as Record<string, string>) || null);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error(err);
        setRows([]);
        setError(isAr ? 'تعذر تحميل كشف الحساب' : 'Failed to load statement');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [customer, isAr]);

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-500 font-bold">
        {isAr ? 'جاري تحميل كشف الحساب...' : 'Loading statement...'}
      </div>
    );
  }
  if (error) {
    return <div className="p-8 text-center text-rose-600 font-bold">{error}</div>;
  }

  return (
    <div className="p-4 space-y-3" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="flex flex-wrap gap-3 text-xs font-bold text-slate-700">
        <span>
          {isAr ? 'العميل' : 'Customer'}: {customer?.name || '—'}
        </span>
        <span className="font-mono">{customer?.code || customer?.id || ''}</span>
        {summary?.closing_balance != null && (
          <span>
            {isAr ? 'الرصيد' : 'Balance'}: {money(summary.closing_balance)}
          </span>
        )}
      </div>
      <div className="overflow-x-auto bg-white border border-gray-300 rounded-lg">
        <table className="w-full text-xs font-bold text-slate-700">
          <thead className="bg-[#FF6900] text-white">
            <tr>
              <th className="p-2 text-center">{isAr ? 'التاريخ' : 'Date'}</th>
              <th className="p-2 text-center">{isAr ? 'المستند' : 'Doc'}</th>
              <th className="p-2 text-start">{isAr ? 'البيان' : 'Description'}</th>
              <th className="p-2 text-center">{isAr ? 'مدين' : 'Debit'}</th>
              <th className="p-2 text-center">{isAr ? 'دائن' : 'Credit'}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={5} className="p-8 text-center text-slate-400">
                  {isAr ? 'لا توجد حركات لهذا العميل' : 'No movements for this customer'}
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => (
                <tr key={`${row.document_code || 'row'}-${idx}`} className="border-t border-gray-200">
                  <td className="p-2 text-center font-mono">{row.date || '—'}</td>
                  <td className="p-2 text-center font-mono">{row.document_code || '—'}</td>
                  <td className="p-2 text-start">{row.transaction_label || row.transaction_type || '—'}</td>
                  <td className="p-2 text-center">{money(row.debit)}</td>
                  <td className="p-2 text-center">{money(row.credit)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
