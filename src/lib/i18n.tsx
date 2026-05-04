import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';

type Language = 'ar' | 'en';

interface Translations {
  [key: string]: {
    ar: string;
    en: string;
  };
}

export const translations: Translations = {
  app_name: { ar: 'قباني للأثاث - نظام الجزاءات', en: 'Kabbani Furniture - Penalty System' },
  login: { ar: 'تسجيل الدخول', en: 'Login' },
  logout: { ar: 'تسجيل الخروج', en: 'Logout' },
  manager_view: { ar: 'لوحة تحكم المدير', en: 'Manager Dashboard' },
  hr_view: { ar: 'لوحة تحكم الموارد البشرية', en: 'HR Dashboard' },
  new_request: { ar: 'طلب جزاء جديد', en: 'New Penalty Request' },
  employee_name: { ar: 'اسم الموظف', en: 'Employee Name' },
  employee_id: { ar: 'الرقم الوظيفي', en: 'Employee ID' },
  department: { ar: 'القسم', en: 'Department' },
  work_location: { ar: 'موقع العمل / الفرع', en: 'Work Location / Branch' },
  penalty_type: { ar: 'نوع الجزاء', en: 'Type of Penalty' },
  penalty_value: { ar: 'قيمة الجزاء', en: 'Penalty Value' },
  reason: { ar: 'سبب الجزاء', en: 'Reason for Penalty' },
  date: { ar: 'تاريخ الجزاء', en: 'Date of Penalty' },
  submitted_by: { ar: 'مقدم الطلب', en: 'Submitted By' },
  status: { ar: 'الحالة', en: 'Status' },
  pending: { ar: 'قيد الانتظار', en: 'Pending' },
  approved: { ar: 'تمت الموافقة', en: 'Approved' },
  rejected: { ar: 'مرفوض', en: 'Rejected' },
  submit: { ar: 'إرسال', en: 'Submit' },
  cancel: { ar: 'إلغاء', en: 'Cancel' },
  administrative: { ar: 'جزاء إداري', en: 'Administrative Penalty' },
  warning: { ar: 'تنبيه (لفت نظر)', en: 'Warning (Attention Notice)' },
  final_warning: { ar: 'إنذار نهائي (فصل)', en: 'Final Warning' },
  hr_comments: { ar: 'ملاحظات الموارد البشرية', en: 'HR Comments' },
  search: { ar: 'بحث باسم الموظف...', en: 'Search employee name...' },
  filter: { ar: 'تصفية', en: 'Filter' },
  export_excel: { ar: 'تصدير إلى Excel', en: 'Export to Excel' },
  print: { ar: 'طباعة التقرير', en: 'Print Report' },
  required_field: { ar: 'حقل مطلوب', en: 'Required field' },
  profile_not_set: { ar: 'لم يتم العثور على ملف تعريف المستخدم. يرجى مراجعة المسؤول.', en: 'User profile not found. Please contact admin.' },
  welcome: { ar: 'مرحباً', en: 'Welcome' },
  save_changes: { ar: 'حفظ التغييرات', en: 'Save Changes' },
  actions: { ar: 'إجراءات', en: 'Actions' }
};

interface I18nContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: string) => string;
  isRTL: boolean;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>('ar');

  const t = (key: string) => {
    return translations[key]?.[lang] || key;
  };

  const isRTL = lang === 'ar';

  useEffect(() => {
    document.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
  }, [lang, isRTL]);

  return (
    <I18nContext.Provider value={{ lang, setLang, t, isRTL }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used within I18nProvider');
  return context;
}
