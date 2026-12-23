import React from 'react';

type CustomerRow = Record<string, any> | null | undefined;

function text(value: unknown) {
  if (value == null) return '';
  if (typeof value === 'boolean') return value ? 'نعم' : 'لا';
  if (Array.isArray(value)) return '';
  return String(value).trim();
}

function Field({ label, value }: { label: string; value: unknown }) {
  const shown = text(value) || '—';
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
      <div className="text-[10px] font-extrabold text-slate-500">{label}</div>
      <div className="mt-0.5 break-words text-xs font-bold text-slate-800">{shown}</div>
    </div>
  );
}

export function CustomerSavedFieldsPanel({ lang, customer }: { lang: string; customer: CustomerRow }) {
  const isAr = lang === 'ar';
  if (!customer) return null;
  const guarantors = Array.isArray(customer.guarantors)
    ? customer.guarantors.filter((g: any) => g && (g.name || g.phone || g.nationalId))
    : [];
  const customFields = Array.isArray(customer.customFields) ? customer.customFields : [];
  const images = Array.isArray(customer.identityImages) ? customer.identityImages : [];

  const fields: Array<[string, string, unknown]> = [
    ['كود العميل', 'Code', customer.code || customer.id],
    ['اسم العميل', 'Name', customer.name],
    ['نوع العميل', 'Type', customer.type],
    ['حالة العميل', 'Status', customer.status],
    ['المجموعة', 'Group', customer.group || customer.groupName],
    ['الهاتف', 'Phone', customer.phone || customer.ownerPhone],
    ['واتساب', 'WhatsApp', customer.whatsapp],
    ['البريد', 'Email', customer.email],
    ['رقم الهوية', 'National ID', customer.nationalId],
    ['اسم المالك', 'Owner', customer.ownerName],
    ['هاتف المالك', 'Owner phone', customer.ownerPhone],
    ['اسم المسئول', 'Manager', customer.managerName],
    ['هاتف المسئول', 'Manager phone', customer.managerPhone],
    ['السجل التجاري', 'Commercial register', customer.commercialRegister],
    ['البطاقة الضريبية', 'Tax card', customer.taxCard || customer.taxId],
    ['المدينة', 'City', customer.city || customer.governorate],
    ['المنطقة', 'Region', customer.region],
    ['العنوان', 'Address', customer.addressDetails || customer.currentAddress || customer.address],
    ['العنوان الحالي', 'Current address', customer.currentAddress],
    ['عنوان سابق', 'Previous address', customer.prevAddress],
    ['رابط الخريطة', 'Map link', customer.googleMapLink],
    ['الفرع', 'Branch', customer.branch || customer.branchName],
    ['حد الائتمان', 'Credit limit', customer.creditLimit],
    ['الرصيد', 'Balance', customer.balance],
    ['الوظيفة', 'Job', customer.job],
    ['اسم الزوج / الزوجة', 'Spouse', customer.spouseName],
    ['رصيد النقاط', 'Points', customer.pointsBalance],
    ['التقييم', 'Rating', customer.rating],
    ['دفتر رقم', 'Book no', customer.bookNumber],
    ['ليست رقم', 'List no', customer.listNumber],
    ['تأكيد الهاتف', 'Phone verified', customer.isPhoneVerified ? (customer.verifiedVia || (isAr ? 'مؤكد' : 'Verified')) : ''],
    ['ملاحظات', 'Notes', customer.notes],
    ['اسم المحامي', 'Lawyer', customer.lawyerName],
    ['تاريخ الإيصال', 'Receipt date', customer.receiptDate],
    ['رقم القضية', 'Case number', customer.caseNumber],
    ['تاريخ الحصر', 'Inventory date', customer.inventoryDate],
    ['تقرير المحامي', 'Lawyer report', customer.lawyerReport],
    ['تاريخ الإنشاء', 'Created', customer.createdAt],
    ['أنشأه', 'Created by', customer.createdByName],
    ['تاريخ التعديل', 'Updated', customer.updatedAt],
  ];

  return (
    <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50/40 p-3">
      <div className="mb-2 text-xs font-black text-slate-800">
        {isAr ? 'كل البيانات المسجلة للعميل' : 'All saved customer data'}
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {fields.map(([ar, en, value]) => (
          <Field key={ar} label={isAr ? ar : en} value={value} />
        ))}
      </div>
      {guarantors.length > 0 && (
        <div className="mt-3 space-y-2">
          <div className="text-[11px] font-black text-slate-700">{isAr ? 'الضامنون' : 'Guarantors'}</div>
          {guarantors.map((g: any, i: number) => (
            <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              <Field label={isAr ? 'اسم الضامن' : 'Guarantor'} value={g.name} />
              <Field label={isAr ? 'هوية الضامن' : 'Guarantor ID'} value={g.nationalId} />
              <Field label={isAr ? 'هاتف الضامن' : 'Guarantor phone'} value={g.phone} />
              <Field label={isAr ? 'واتساب الضامن' : 'Guarantor WhatsApp'} value={g.whatsapp} />
              <Field label={isAr ? 'وظيفة الضامن' : 'Guarantor job'} value={g.job} />
              <Field label={isAr ? 'صلة القرابة' : 'Relation'} value={g.relation} />
              <Field label={isAr ? 'حساب الضامن' : 'Guarantor account'} value={g.accountNumber} />
              <Field label={isAr ? 'عنوان الضامن' : 'Guarantor address'} value={g.address} />
            </div>
          ))}
        </div>
      )}
      {customFields.length > 0 && (
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {customFields.map((field: any, i: number) => (
            <Field
              key={i}
              label={String(field?.label || field?.name || `${isAr ? 'حقل' : 'Field'} ${i + 1}`)}
              value={field?.value ?? field}
            />
          ))}
        </div>
      )}
      {images.length > 0 && (
        <div className="mt-3 flex gap-2 overflow-x-auto">
          {images.map((src: string, i: number) => (
            <img key={i} src={src} alt="" className="h-24 rounded-lg border border-slate-200 bg-white object-contain" />
          ))}
        </div>
      )}
    </div>
  );
}
