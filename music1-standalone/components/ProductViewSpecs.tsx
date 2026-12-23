import React from "react";

type Option = { id?: string; nameAr?: string; name?: string; nameEn?: string };

type Props = {
  lang: "ar" | "en";
  product: any;
  barcode: string;
  code: string;
  name: string;
  brand: string;
  description: string;
  showInStore: boolean;
  season: string;
  costPrice: number;
  profitMargin: number;
  sellPrice: number;
  promoPrice: number | "" | null;
  supplier: string;
  section: string;
  group: string;
  item: string;
  mainImage: string | null;
  subImages: (string | null)[];
  reorderPoint: number;
  reorderActive: boolean;
  salePercent: number;
  salePercentActive: boolean;
  variants: any[];
  extraUnits: any[];
};

function labelOf(options: Option[] | undefined, id: string, fallback = "") {
  const hit = (options || []).find((row) => String(row.id) === String(id));
  return (
    hit?.nameAr ||
    (hit as any)?.name_ar ||
    hit?.name ||
    hit?.nameEn ||
    (hit as any)?.name_en ||
    fallback ||
    "—"
  );
}

function Box({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] text-slate-500 font-bold mb-1">{label}</div>
      <div className="h-9 px-2 rounded-[6px] bg-slate-50 border border-slate-200 flex items-center text-[12px] font-extrabold text-slate-800 truncate">
        {value || "—"}
      </div>
    </div>
  );
}

export function catalogLabel(options: Option[] | undefined, id: string, fallback = "") {
  return labelOf(options, id, fallback);
}

export function ProductViewSpecs(props: Props) {
  const ar = props.lang === "ar";
  const offer =
    props.promoPrice === "" || props.promoPrice == null
      ? "—"
      : Number(props.promoPrice).toFixed(2);

  return (
    <div className="overflow-y-auto flex-1 px-4 py-3 space-y-3" dir={ar ? "rtl" : "ltr"}>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Box label={ar ? "باركود الصنف" : "Barcode"} value={props.barcode} />
        <Box label={ar ? "موديل" : "Model"} value={props.code} />
        <Box label={ar ? "اسم الصنف" : "Name"} value={props.name} />
        <Box label={ar ? "العلامة التجارية" : "Brand"} value={props.brand} />
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="text-[11px] text-slate-500 font-bold">
          {ar ? "وصف الصنف" : "Description"}
        </div>
        <label className="flex items-center gap-2 text-[12px] font-bold text-slate-700">
          <input type="checkbox" checked={props.showInStore} readOnly />
          {ar ? "ظهور في المتجر" : "Show in store"}
        </label>
      </div>
      <div className="min-h-[54px] px-3 py-2 rounded-[6px] bg-slate-50 border border-slate-200 text-[12px] font-bold text-slate-700">
        {props.description || (ar ? "لا يوجد وصف مدخل لهذا الصنف." : "No description")}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Box label={ar ? "الموسم" : "Season"} value={props.season} />
        <Box label={ar ? "سعر الشراء" : "Cost"} value={Number(props.costPrice || 0).toFixed(2)} />
        <Box
          label={ar ? "نسبة الربح %" : "Margin %"}
          value={<span className="text-emerald-600">{Number(props.profitMargin || 0)}%</span>}
        />
        <Box label={ar ? "سعر البيع" : "Sell"} value={Number(props.sellPrice || 0).toFixed(2)} />
        <Box label={ar ? "سعر العرض" : "Offer"} value={offer} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1.1fr_1fr] gap-3">
        <div className="space-y-3">
          <Box label={ar ? "اسم المورد" : "Supplier"} value={props.supplier} />
          <Box label={ar ? "مجموعة الصنف" : "Group"} value={props.group} />
          <div className="border border-slate-200 rounded-[8px] p-3 space-y-2">
            <div className="text-[12px] font-extrabold text-slate-700">
              {ar ? "إعدادات حد إعادة الطلب الآمن" : "Reorder settings"}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Box
                label={ar ? "تنبيه عند رصيد" : "Reorder qty"}
                value={props.reorderActive ? `${props.reorderPoint} ${ar ? "قطعة" : "pcs"}` : "—"}
              />
              <Box
                label={ar ? "تنبيه عند مبيعات" : "Sales %"}
                value={props.salePercentActive ? `${props.salePercent}%` : "—"}
              />
            </div>
          </div>
        </div>
        <div className="space-y-3">
          <Box label={ar ? "القسم الرئيسي" : "Section"} value={props.section} />
          <Box label={ar ? "بنود الأصناف" : "Item"} value={props.item} />
          <div>
            <div className="text-[11px] text-slate-500 font-bold mb-1">
              {ar ? "الصورة الأساسية" : "Main image"}
            </div>
            <div className="h-[120px] rounded-[8px] border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden">
              {props.mainImage ? (
                <img src={props.mainImage} alt="" className="h-full w-full object-contain" />
              ) : (
                <span className="text-[11px] text-slate-400 font-bold">
                  {ar ? "لا توجد صورة أساسية" : "No main image"}
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="h-14 rounded-[6px] border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center"
                >
                  {props.subImages[idx] ? (
                    <img src={props.subImages[idx] as string} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-slate-300 text-lg">▣</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="h-9 px-3 rounded-[6px] bg-slate-50 border border-slate-200 flex items-center gap-2 text-[12px] font-bold text-slate-700">
        <input type="checkbox" checked={props.variants.length > 0} readOnly />
        {ar ? "إعدادات الألوان والمقاسات والمتغيرات للصنف" : "Colors, sizes and variants"}
      </div>
      {props.variants.length > 0 ? (
        <div className="border border-slate-200 rounded-[6px] overflow-hidden">
          {props.variants.map((variant, idx) => (
            <div key={variant.id || idx} className="flex items-center justify-between px-3 py-2 border-b border-slate-100 text-[12px] font-bold">
              <span>
                {[variant.sizeName, variant.colorName].filter(Boolean).join(" / ") || "—"}
              </span>
              <span className="font-mono text-slate-500">{variant.barcode || "—"}</span>
            </div>
          ))}
        </div>
      ) : null}
      {props.extraUnits.length > 0 ? (
        <div className="border border-slate-200 rounded-[6px] overflow-hidden">
          {props.extraUnits.map((unit, idx) => (
            <div key={idx} className="flex items-center justify-between px-3 py-2 border-b border-slate-100 text-[12px] font-bold">
              <span>{unit.unitName || unit.name || "—"}</span>
              <span className="font-mono">{unit.pieces || unit.qty || "—"}</span>
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
