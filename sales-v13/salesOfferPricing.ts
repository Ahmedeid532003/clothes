/** تسعير صنف عليه عرض/أوكازيون: سعر البيع الأصلي، قيمة الخصم، والسعر بعد الخصم. */
export function salesOfferPricing(product: Record<string, any> | null | undefined) {
  const sale =
    Number(product?.sellPrice ?? product?.sale_price ?? product?.price ?? product?.unit_sale_price ?? 0) || 0;
  const offer =
    Number(product?.promoPrice ?? product?.offerPrice ?? product?.offer_price ?? 0) || 0;
  const net = offer > 0 && (sale <= 0 || offer < sale) ? offer : sale;
  const base = sale > 0 ? sale : net;
  return {
    sale: base,
    net,
    discount: Math.max(0, Number((base - net).toFixed(2))),
  };
}

export function findSalesProduct(
  products: Array<Record<string, any>> | null | undefined,
  line: Record<string, any> | null | undefined,
) {
  const rows = products || [];
  const code = String(line?.code || line?.product_code || '').trim();
  const barcode = String(line?.barcode || '').trim();
  const id = String(line?.productId || line?.id || '').trim();
  const variantMatch = (row: Record<string, any>) =>
    (row.variants || []).some(
      (variant: Record<string, any>) =>
        (id && String(variant.id) === id) || (barcode && String(variant.barcode) === barcode),
    );
  return (
    rows.find((row) => id && (String(row.id) === id || String(row.variantId) === id || variantMatch(row))) ||
    rows.find((row) => code && String(row.code) === code) ||
    rows.find((row) => barcode && (String(row.barcode) === barcode || variantMatch(row))) ||
    null
  );
}

export function priceOrderLine(
  line: Record<string, any>,
  products?: Array<Record<string, any>> | null,
) {
  const qty = Number(line?.qty || line?.quantity || 1) || 1;
  const product = findSalesProduct(products, line);
  const priced = salesOfferPricing(
    product || {
      sellPrice: line?.sellPrice,
      promoPrice: line?.promoPrice,
      offer_price: line?.offer_price,
    },
  );
  const sale = priced.sale || Number(line?.sellPrice) || 0;
  const discount = product ? priced.discount : Number(line?.discountValue) || 0;
  const net = Math.max(0, sale - discount);
  return {
    ...line,
    sellPrice: sale,
    discountValue: discount,
    promoPrice: net,
    total: Number((net * qty).toFixed(2)),
  };
}

export function priceOrderItems(
  items: Array<Record<string, any>> | null | undefined,
  products?: Array<Record<string, any>> | null,
) {
  return (items || []).map((line) => priceOrderLine(line, products));
}

export function orderLinesTotal(items: Array<Record<string, any>> | null | undefined) {
  return (items || []).reduce((sum, line) => sum + (Number(line?.total) || 0), 0);
}

export function orderLinesDiscount(items: Array<Record<string, any>> | null | undefined) {
  return (items || []).reduce(
    (sum, line) => sum + (Number(line?.discountValue) || 0) * (Number(line?.qty) || 1),
    0,
  );
}
