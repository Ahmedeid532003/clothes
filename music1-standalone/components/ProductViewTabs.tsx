import React, { useEffect, useState } from "react";
import { Layers, Package, RefreshCw, TrendingUp, DollarSign } from "lucide-react";
import {
  fetchProductItemMovement,
  fetchProductItemPromotions,
  type ProductMovementReport,
  type ProductPromotionRow,
} from "@/lib/api/productItemCard";

type Props = {
  lang: "ar" | "en";
  productId: string;
  tab: "movement" | "promotions";
  branch: string;
  startDate: string;
  endDate: string;
  onBranch: (value: string) => void;
  onStartDate: (value: string) => void;
  onEndDate: (value: string) => void;
};

function dash(value: string | undefined) {
  return value ? value : "-";
}

function money(value: string | undefined) {
  if (!value) return "-";
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function ProductViewTabs({
  lang,
  productId,
  tab,
  branch,
  startDate,
  endDate,
  onBranch,
  onStartDate,
  onEndDate,
}: Props) {
  const ar = lang === "ar";
  const [showAll, setShowAll] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [movement, setMovement] = useState<ProductMovementReport | null>(null);
  const [promos, setPromos] = useState<ProductPromotionRow[]>([]);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!productId) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    const run = async () => {
      try {
        if (tab === "movement") {
          const data = await fetchProductItemMovement(productId, {
            branch: branch === "all" ? undefined : branch,
            date_from: showAll ? undefined : startDate,
            date_to: showAll ? undefined : endDate,
            all: showAll,
          });
          if (!cancelled) setMovement(data);
        } else {
          const data = await fetchProductItemPromotions(productId);
          if (!cancelled) setPromos(data.rows || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : ar ? "تعذر تحميل البيانات" : "Could not load data");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [productId, tab, branch, startDate, endDate, showAll, reloadKey, ar]);

  if (tab === "promotions") {
    return (
      <div className="p-3 overflow-auto flex-1" dir={ar ? "rtl" : "ltr"}>
        {error ? <div className="text-rose-600 text-xs font-bold mb-2">{error}</div> : null}
        <div className="border border-slate-200 rounded-[8px] overflow-hidden">
          <table className="w-full text-[11px] text-center">
            <thead>
              <tr className="bg-[#0a1945] text-white">
                <th className="py-2 px-2 font-extrabold">{ar ? "التاريخ" : "Date"}</th>
                <th className="py-2 px-2 font-extrabold">{ar ? "رقم مستند" : "Doc No"}</th>
                <th className="py-2 px-2 font-extrabold">{ar ? "نوع المستند" : "Type"}</th>
                <th className="py-2 px-2 font-extrabold">{ar ? "كمية" : "Qty"}</th>
                <th className="py-2 px-2 font-extrabold">{ar ? "سعر شراء سابق" : "Prev Buy"}</th>
                <th className="py-2 px-2 font-extrabold">{ar ? "سعر بيع سابق" : "Prev Sell"}</th>
                <th className="py-2 px-2 font-extrabold">{ar ? "زيادة / خصم" : "Change"}</th>
                <th className="py-2 px-2 font-extrabold">{ar ? "شرك حالي" : "Current"}</th>
                <th className="py-2 px-2 font-extrabold">{ar ? "سعر البيع" : "Sell"}</th>
                <th className="py-2 px-2 font-extrabold">{ar ? "سعر العرض" : "Offer"}</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-6 text-slate-400 font-bold">
                    {ar ? "جاري التحميل..." : "Loading..."}
                  </td>
                </tr>
              ) : promos.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-6 text-slate-400 font-bold">
                    {ar ? "لا توجد عروض ترويجية مسجلة لهذا الصنف" : "No promotions recorded for this item"}
                  </td>
                </tr>
              ) : (
                promos.map((row) => (
                  <tr key={`${row.doc_no}-${row.date}`} className="border-t border-slate-100">
                    <td className="py-2 px-2 font-mono">{row.date}</td>
                    <td className="py-2 px-2 font-mono">{row.doc_no}</td>
                    <td className="py-2 px-2">{row.doc_type}</td>
                    <td className="py-2 px-2 font-mono">{row.qty}</td>
                    <td className="py-2 px-2 font-mono">${money(row.prev_buy)}</td>
                    <td className="py-2 px-2 font-mono">${money(row.prev_sell)}</td>
                    <td className={`py-2 px-2 font-extrabold ${row.delta_kind === "increase" ? "text-emerald-600" : "text-red-500"}`}>
                      {row.delta}
                    </td>
                    <td className="py-2 px-2 font-mono text-emerald-600">${money(row.current_price)}</td>
                    <td className="py-2 px-2 font-mono">${money(row.sell_price)}</td>
                    <td className="py-2 px-2 font-mono text-red-500">${money(row.offer_price)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  const summary = movement?.summary;
  const rows = movement?.rows || [];
  const totals = movement?.totals;

  return (
    <div className="p-3 overflow-auto flex-1 space-y-3" dir={ar ? "rtl" : "ltr"}>
      <div className="flex items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-[11px] font-bold text-slate-600">
          <input
            type="checkbox"
            checked={showAll}
            onChange={(e) => setShowAll(e.target.checked)}
          />
          {ar ? "عرض كافة الحركات للصنف" : "Show all item movements"}
        </label>
        <button
          type="button"
          onClick={() => setReloadKey((n) => n + 1)}
          className="w-8 h-8 rounded-full border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50"
          title={ar ? "تحديث" : "Refresh"}
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
        <label className="flex items-center gap-2 text-[12px] font-bold text-slate-600">
          <span className="shrink-0">{ar ? "الفرع:" : "Branch:"}</span>
          <select
            value={branch}
            onChange={(e) => onBranch(e.target.value)}
            className="flex-1 h-9 border border-slate-200 rounded-[6px] px-2 bg-white"
          >
            <option value="all">{ar ? "جميع الفروع" : "All branches"}</option>
            {(movement?.branches || []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-2 text-[12px] font-bold text-slate-600">
          <span>{ar ? "من:" : "From:"}</span>
          <input
            type="date"
            value={startDate}
            disabled={showAll}
            onChange={(e) => onStartDate(e.target.value)}
            className="h-9 border border-slate-200 rounded-[6px] px-2 font-mono"
          />
          <span>{ar ? "إلى:" : "To:"}</span>
          <input
            type="date"
            value={endDate}
            disabled={showAll}
            onChange={(e) => onEndDate(e.target.value)}
            className="h-9 border border-slate-200 rounded-[6px] px-2 font-mono"
          />
        </div>
      </div>

      {error ? <div className="text-rose-600 text-xs font-bold">{error}</div> : null}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <SummaryCard
          title={ar ? "إجمالي وارد" : "Total In"}
          qty={summary?.in_qty}
          value={summary?.in_value}
          icon={<Package size={16} className="text-orange-500" />}
          tone="border-slate-200"
        />
        <SummaryCard
          title={ar ? "إجمالي صادر" : "Total Out"}
          qty={summary?.out_qty}
          value={summary?.out_value}
          icon={<DollarSign size={16} className="text-orange-500" />}
          tone="border-slate-200"
        />
        <SummaryCard
          title={ar ? "الرصيد الحالي" : "Current Balance"}
          qty={summary?.balance_qty}
          value={summary?.balance_value}
          icon={<Layers size={16} className="text-orange-500" />}
          tone="border-slate-200"
        />
        <SummaryCard
          title={ar ? "صافي مبيعات بسعر مستهدف" : "Net sales at target price"}
          qty={summary?.net_sales_qty}
          value={summary?.net_sales_value}
          icon={<TrendingUp size={16} className="text-emerald-600" />}
          tone="border-emerald-200 bg-emerald-50/40"
        />
      </div>

      <div className="border border-slate-200 rounded-[8px] overflow-auto">
        <table className="w-full text-[11px] text-center min-w-[860px]">
          <thead>
            <tr className="bg-[#FF6900] text-white">
              <th rowSpan={2} className="px-2 py-2 font-extrabold">{ar ? "التاريخ" : "Date"}</th>
              <th rowSpan={2} className="px-2 py-2 font-extrabold">{ar ? "رقم المستند" : "Doc"}</th>
              <th rowSpan={2} className="px-2 py-2 font-extrabold">{ar ? "بيان" : "Statement"}</th>
              <th colSpan={3} className="px-2 py-1 font-extrabold border-r border-white/30">{ar ? "وارد" : "In"}</th>
              <th colSpan={3} className="px-2 py-1 font-extrabold border-r border-white/30">{ar ? "صادر" : "Out"}</th>
              <th colSpan={3} className="px-2 py-1 font-extrabold border-r border-white/30">{ar ? "الرصيد" : "Balance"}</th>
            </tr>
            <tr className="bg-[#FF6900] text-white">
              <th className="px-2 py-1">{ar ? "كمية" : "Qty"}</th>
              <th className="px-2 py-1">{ar ? "سعر" : "Price"}</th>
              <th className="px-2 py-1">{ar ? "إجمالي" : "Total"}</th>
              <th className="px-2 py-1">{ar ? "كمية" : "Qty"}</th>
              <th className="px-2 py-1">{ar ? "سعر" : "Price"}</th>
              <th className="px-2 py-1">{ar ? "إجمالي" : "Total"}</th>
              <th className="px-2 py-1">{ar ? "كمية" : "Qty"}</th>
              <th className="px-2 py-1">{ar ? "سعر" : "Price"}</th>
              <th className="px-2 py-1">{ar ? "إجمالي" : "Total"}</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={12} className="py-6 text-slate-400 font-bold">
                  {ar ? "جاري التحميل..." : "Loading..."}
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={12} className="py-6 text-slate-400 font-bold">
                  {ar ? "لا توجد حركات لهذا الصنف في الفترة المحددة" : "No movements in this period"}
                </td>
              </tr>
            ) : (
              rows.map((row, idx) => (
                <tr key={`${row.doc_no}-${row.kind}-${idx}`} className="border-t border-slate-100">
                  <td className="px-2 py-1.5 font-mono">{dash(row.date)}</td>
                  <td className="px-2 py-1.5 font-mono text-[#FF6900] font-extrabold">{dash(row.doc_no)}</td>
                  <td className="px-2 py-1.5 font-bold">{row.statement}</td>
                  <td className="px-2 py-1.5 font-mono text-emerald-600 font-extrabold">{dash(row.in_qty)}</td>
                  <td className="px-2 py-1.5 font-mono">{row.in_price ? money(row.in_price) : "-"}</td>
                  <td className="px-2 py-1.5 font-mono text-emerald-700">{row.in_total ? money(row.in_total) : "-"}</td>
                  <td className="px-2 py-1.5 font-mono text-red-500 font-extrabold">{dash(row.out_qty)}</td>
                  <td className="px-2 py-1.5 font-mono">{row.out_price ? money(row.out_price) : "-"}</td>
                  <td className="px-2 py-1.5 font-mono text-red-500">{row.out_total ? money(row.out_total) : "-"}</td>
                  <td className="px-2 py-1.5 font-mono font-extrabold">{dash(row.balance_qty)}</td>
                  <td className="px-2 py-1.5 font-mono">{money(row.balance_price)}</td>
                  <td className="px-2 py-1.5 font-mono text-red-600 font-extrabold">{money(row.balance_total)}</td>
                </tr>
              ))
            )}
            {totals && rows.length > 0 ? (
              <tr className="bg-slate-100 font-extrabold border-t border-slate-200">
                <td colSpan={3} className="px-2 py-2">{ar ? "إجماليات" : "Totals"}</td>
                <td className="px-2 py-2 font-mono text-emerald-700">{totals.in_qty}</td>
                <td>-</td>
                <td className="px-2 py-2 font-mono text-emerald-700">{money(totals.in_value)}</td>
                <td className="px-2 py-2 font-mono text-red-500">{totals.out_qty}</td>
                <td>-</td>
                <td className="px-2 py-2 font-mono text-red-500">{money(totals.out_value)}</td>
                <td className="px-2 py-2 font-mono">{totals.balance_qty}</td>
                <td>-</td>
                <td className="px-2 py-2 font-mono text-red-600">{money(totals.balance_value)}</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SummaryCard({
  title,
  qty,
  value,
  icon,
  tone,
}: {
  title: string;
  qty?: string;
  value?: string;
  icon: React.ReactNode;
  tone: string;
}) {
  return (
    <div className={`rounded-[8px] border px-3 py-2 ${tone}`}>
      <div className="flex items-center justify-between text-[11px] font-extrabold text-slate-600">
        <span>{title}</span>
        {icon}
      </div>
      <div className="mt-1 flex items-end justify-between">
        <div className="text-[15px] font-black text-slate-800 font-mono">{money(value)}</div>
        <div className="text-[12px] font-black text-slate-700">
          {qty || "0"} <span className="text-[10px] text-slate-400">عدد</span>
        </div>
      </div>
    </div>
  );
}
