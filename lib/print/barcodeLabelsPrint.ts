import type { BarcodeLabelDto } from '@/lib/api/inventory';
import { fmtPriceEn } from './okazionBarcodePrint';

export type PrintableBarcodeItem = {
  barcode: string;
  product_name?: string;
  product_code?: string;
  size_name?: string;
  color_name?: string;
  sale_price?: string | number;
  offer_price?: string | number;
  quantity?: string | number;
  branch_name?: string;
  brand_name?: string;
  supplier_name?: string;
  scale_barcode?: string;
};

function toPrintable(lb: PrintableBarcodeItem | BarcodeLabelDto): PrintableBarcodeItem {
  return {
    barcode: String(lb.barcode || ''),
    product_name: lb.product_name || '',
    product_code: lb.product_code || '',
    size_name: 'size_name' in lb ? lb.size_name || '' : '',
    color_name: 'color_name' in lb ? lb.color_name || '' : '',
    sale_price: lb.sale_price ?? '',
    offer_price: lb.offer_price,
    quantity: lb.quantity ?? 1,
    branch_name: lb.branch_name || '',
    brand_name: lb.brand_name || '',
    supplier_name: lb.supplier_name || '',
    scale_barcode: lb.scale_barcode || lb.barcode || '',
  };
}

function labelBlock(lb: PrintableBarcodeItem, idx: number): string {
  const code = String(lb.scale_barcode || lb.barcode || '').trim();
  const displayBc = code.replace(/\D/g, '') || code;
  const priceRaw = lb.offer_price && Number(lb.offer_price) > 0 ? lb.offer_price : lb.sale_price;
  const price = fmtPriceEn(priceRaw as string | number | undefined);
  const productLine = `${lb.product_name || ''} ${lb.product_code || ''}`.trim();
  const meta = [lb.size_name, lb.color_name, lb.brand_name].filter(Boolean).join(' / ');

  return `
    <div class="lbl" data-idx="${idx}">
      ${lb.branch_name ? `<div class="branch">${lb.branch_name}</div>` : ''}
      <div class="product">${productLine || '—'}</div>
      ${meta ? `<div class="meta">${meta}</div>` : ''}
      <svg class="bc-svg" data-bc="${code}"></svg>
      <div class="bc-num">*${displayBc}*</div>
      <div class="price">${price} ج.م.</div>
    </div>`;
}

function buildHtml(expanded: PrintableBarcodeItem[]): string {
  return `<!DOCTYPE html>
<html dir="rtl" lang="ar">
<head>
  <meta charset="utf-8"/>
  <title>Barcode Labels</title>
  <script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"><\/script>
  <style>
    @page { margin: 2mm; size: 58mm auto; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Cairo', 'Arial', 'Tahoma', sans-serif;
      background: #fff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .lbl {
      width: 56mm;
      min-height: 38mm;
      margin: 1.5mm auto;
      padding: 2mm 2.5mm;
      text-align: center;
      page-break-inside: avoid;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 1mm;
    }
    .branch { font-size: 10pt; font-weight: 900; width: 100%; word-break: break-word; }
    .product { font-size: 10pt; font-weight: 700; width: 100%; word-break: break-word; line-height: 1.2; }
    .meta { font-size: 7.5pt; color: #333; width: 100%; }
    .bc-svg { width: 50mm; height: 14mm; display: block; margin: 1mm 0 0; }
    .bc-num {
      font-family: 'Courier New', monospace;
      font-size: 11pt;
      font-weight: 700;
      letter-spacing: 0.5px;
      direction: ltr;
      unicode-bidi: embed;
    }
    .price {
      font-size: 13pt;
      font-weight: 900;
      direction: ltr;
      unicode-bidi: embed;
      margin-top: 0.5mm;
    }
    @media screen { .lbl { border: 1px dashed #ccc; } }
  </style>
</head>
<body>
  ${expanded.map((lb, i) => labelBlock(lb, i)).join('')}
  <script>
    document.querySelectorAll('.bc-svg').forEach(function(svg) {
      var code = svg.getAttribute('data-bc') || '';
      if (!code) return;
      try {
        JsBarcode(svg, code, {
          format: code.length === 13 ? 'EAN13' : 'CODE128',
          width: code.length === 13 ? 1.6 : 1.4,
          height: 48,
          displayValue: false,
          margin: 0,
          background: '#ffffff',
          lineColor: '#000000'
        });
      } catch (e) {
        try {
          JsBarcode(svg, code, { format: 'CODE128', width: 1.4, height: 48, displayValue: false, margin: 0 });
        } catch (e2) {}
      }
    });
    setTimeout(function() { window.focus(); window.print(); }, 450);
  <\/script>
</body>
</html>`;
}

/** Print via same-document hidden iframe — works inside product canvas iframe (window.open is often blocked). */
function printViaHiddenIframe(html: string): boolean {
  try {
    const existing = document.getElementById('mahaly-barcode-print-frame');
    if (existing) existing.remove();

    const frame = document.createElement('iframe');
    frame.id = 'mahaly-barcode-print-frame';
    frame.setAttribute('aria-hidden', 'true');
    frame.style.cssText =
      'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none;';
    document.body.appendChild(frame);

    const doc = frame.contentDocument || frame.contentWindow?.document;
    if (!doc) {
      frame.remove();
      return false;
    }
    doc.open();
    doc.write(html);
    doc.close();

    const cleanup = () => {
      setTimeout(() => {
        try {
          frame.remove();
        } catch {
          /* ignore */
        }
      }, 1500);
    };
    frame.contentWindow?.addEventListener?.('afterprint', cleanup);
    setTimeout(cleanup, 60_000);
    return true;
  } catch {
    return false;
  }
}

/** طباعة ملصقات باركود عامة (شاشة طباعة الباركود) — آمنة داخل iframe الكانفاس. */
export function printBarcodeLabels(items: Array<PrintableBarcodeItem | BarcodeLabelDto>): boolean {
  const normalized = (items || []).map(toPrintable).filter((x) => x.barcode);
  if (!normalized.length) return false;

  const expanded = normalized.flatMap((lb) => {
    const qty = Math.max(1, Math.round(Number(lb.quantity) || 1));
    return Array.from({ length: qty }, () => lb);
  });

  const html = buildHtml(expanded);

  // Prefer same-document iframe (works in canvas). Fallback to popup for standalone pages.
  if (printViaHiddenIframe(html)) return true;

  try {
    const w = window.open('', '_blank');
    if (!w) return false;
    w.document.write(html);
    w.document.close();
    return true;
  } catch {
    return false;
  }
}
