/**
 * Clinical templates and the health-profile form for the medical mocks.
 * TEMPORARY — see apis/mocks/router.ts.
 */
import { HealthQuestionAudience, HealthQuestionType, ProcedureKind } from '@/apis/@types/common';

export interface RecordTemplate {
  chiefComplaint: string;
  diagnosis: string;
  clinicalNotes: string | null;
  followUpDays: number | null;
  procedures: { kind: ProcedureKind; name: string; note: string | null; cost: string | null }[];
  prescriptions: {
    drugName: string;
    dose: string | null;
    frequency: string | null;
    durationDays: number | null;
    instructions: string | null;
  }[];
}

/** Two visit templates per doctor (by specialty). */
export const RECORD_TEMPLATES: Record<string, RecordTemplate[]> = {
  'doc-1': [
    {
      chiefComplaint: 'ألم في الضرس الخلفي الأيسر عند الأكل',
      diagnosis: 'تسوس عميق في الضرس السفلي الأيسر',
      clinicalNotes: 'تم عمل أشعة بانوراما. يحتاج حشو عصب في الجلسة القادمة.',
      followUpDays: 7,
      procedures: [
        { kind: 'EXAMINATION', name: 'كشف وفحص شامل للفم', note: null, cost: '300' },
        { kind: 'IMAGING', name: 'أشعة بانوراما', note: 'الصورة مرفقة', cost: '250' },
      ],
      prescriptions: [
        {
          drugName: 'أموكسيسيلين 500 مجم',
          dose: 'كبسولة',
          frequency: 'كل 8 ساعات',
          durationDays: 5,
          instructions: 'بعد الأكل',
        },
        {
          drugName: 'بروفين 400 مجم',
          dose: 'قرص',
          frequency: 'عند اللزوم',
          durationDays: 3,
          instructions: 'لا يزيد عن 3 أقراص يوميًا',
        },
      ],
    },
    {
      chiefComplaint: 'متابعة تقويم الأسنان',
      diagnosis: 'سوء إطباق من الدرجة الثانية',
      clinicalNotes: 'تم تغيير السلك وشد التقويم. الالتزام بالفرشاة الخاصة.',
      followUpDays: 30,
      procedures: [{ kind: 'THERAPY', name: 'شد تقويم', note: null, cost: '500' }],
      prescriptions: [],
    },
  ],
  'doc-2': [
    {
      chiefComplaint: 'حبوب وبثور في الوجه منذ 3 شهور',
      diagnosis: 'حب شباب متوسط الشدة',
      clinicalNotes: 'البشرة دهنية. تجنب المكياج الثقيل خلال فترة العلاج.',
      followUpDays: 21,
      procedures: [
        { kind: 'EXAMINATION', name: 'فحص البشرة بالديرماسكوب', note: null, cost: null },
      ],
      prescriptions: [
        {
          drugName: 'كريم أدابالين 0.1%',
          dose: 'طبقة رقيقة',
          frequency: 'مرة يوميًا مساءً',
          durationDays: 60,
          instructions: 'على بشرة جافة ونظيفة',
        },
        {
          drugName: 'غسول سيباميد',
          dose: null,
          frequency: 'مرتين يوميًا',
          durationDays: null,
          instructions: null,
        },
      ],
    },
    {
      chiefComplaint: 'جلسة ليزر إزالة الشعر',
      diagnosis: 'إزالة شعر بالليزر — الجلسة الثالثة',
      clinicalNotes: 'استجابة جيدة. تم رفع الطاقة قليلًا.',
      followUpDays: 30,
      procedures: [
        { kind: 'THERAPY', name: 'ليزر ديود — منطقة الذراعين', note: null, cost: '900' },
      ],
      prescriptions: [
        {
          drugName: 'كريم فيوسيدين',
          dose: 'طبقة رقيقة',
          frequency: 'مرتين يوميًا',
          durationDays: 3,
          instructions: 'في حالة الاحمرار فقط',
        },
      ],
    },
  ],
  'doc-3': [
    {
      chiefComplaint: 'حساسية في الأسنان من المشروبات الباردة',
      diagnosis: 'انحسار اللثة وتآكل المينا',
      clinicalNotes: null,
      followUpDays: null,
      procedures: [{ kind: 'EXAMINATION', name: 'كشف أسنان', note: null, cost: '300' }],
      prescriptions: [
        {
          drugName: 'معجون سنسوداين',
          dose: null,
          frequency: 'مرتين يوميًا',
          durationDays: 30,
          instructions: null,
        },
      ],
    },
    {
      chiefComplaint: 'ألم شديد ليلًا في الضرس العلوي',
      diagnosis: 'التهاب عصب حاد',
      clinicalNotes: 'تم فتح العصب ووضع حشو مؤقت. استكمال الحشو بعد أسبوع.',
      followUpDays: 7,
      procedures: [
        { kind: 'SURGERY', name: 'حشو عصب — المرحلة الأولى', note: 'تخدير موضعي', cost: '1800' },
      ],
      prescriptions: [
        {
          drugName: 'كيتوفان 50 مجم',
          dose: 'قرص',
          frequency: 'كل 12 ساعة',
          durationDays: 3,
          instructions: 'بعد الأكل',
        },
      ],
    },
  ],
  'doc-4': [
    {
      chiefComplaint: 'آلام أسفل الظهر مع تنميل في الساق',
      diagnosis: 'انزلاق غضروفي بسيط L4-L5',
      clinicalNotes: 'برنامج 10 جلسات: تمارين تقوية + موجات تداخلية.',
      followUpDays: 3,
      procedures: [
        { kind: 'THERAPY', name: 'جلسة علاج طبيعي', note: 'تمارين تقوية عضلات الظهر', cost: '350' },
        { kind: 'OTHER', name: 'كمادات حرارية', note: null, cost: null },
      ],
      prescriptions: [],
    },
    {
      chiefComplaint: 'إصابة في الركبة أثناء لعب الكرة',
      diagnosis: 'التواء في الرباط الجانبي للركبة',
      clinicalNotes: 'يُنصح بالراحة النسبية وعدم الجري لمدة أسبوعين.',
      followUpDays: 14,
      procedures: [{ kind: 'EXAMINATION', name: 'تقييم إصابة', note: null, cost: '250' }],
      prescriptions: [
        {
          drugName: 'جل فولتارين',
          dose: 'دهان موضعي',
          frequency: '3 مرات يوميًا',
          durationDays: 10,
          instructions: null,
        },
      ],
    },
  ],
  'doc-5': [
    {
      chiefComplaint: 'تجاعيد حول العين والجبهة',
      diagnosis: 'خطوط تعبيرية ديناميكية',
      clinicalNotes: 'تم حقن 30 وحدة. عدم الانحناء أو النوم لمدة 4 ساعات.',
      followUpDays: 14,
      procedures: [
        { kind: 'OTHER', name: 'حقن بوتوكس — الجبهة وحول العين', note: '30 وحدة', cost: '3500' },
      ],
      prescriptions: [],
    },
    {
      chiefComplaint: 'استشارة قبل عملية تجميل الأنف',
      diagnosis: 'انحراف بسيط في الحاجز الأنفي',
      clinicalNotes: 'مطلوب تحاليل ما قبل العملية وأشعة مقطعية على الجيوب الأنفية.',
      followUpDays: 10,
      procedures: [
        { kind: 'LAB', name: 'صورة دم كاملة وسيولة', note: null, cost: '450' },
        { kind: 'IMAGING', name: 'أشعة مقطعية على الجيوب الأنفية', note: null, cost: '900' },
      ],
      prescriptions: [],
    },
  ],
};

/* ─── Health profile form ─────────────────────────────────────────────────── */

export interface QuestionTemplate {
  id: string;
  parentId?: string;
  showWhen?: boolean;
  label: string;
  helpText?: string;
  type: HealthQuestionType;
  audience?: HealthQuestionAudience;
  required?: boolean;
  minValue?: number;
  maxValue?: number;
  unit?: string;
  multiline?: boolean;
  placeholder?: string;
  options?: string[];
}

export interface SectionTemplate {
  id: string;
  title: string;
  description: string | null;
  questions: QuestionTemplate[];
}

export const HEALTH_SECTIONS: SectionTemplate[] = [
  {
    id: 'hs-1',
    title: 'البيانات الأساسية',
    description: 'معلومات عامة تساعد الطبيب في تقييم الحالة.',
    questions: [
      {
        id: 'hq-weight',
        label: 'الوزن',
        type: 'NUMBER',
        required: true,
        minValue: 2,
        maxValue: 250,
        unit: 'كجم',
        placeholder: 'مثال: 75',
      },
      { id: 'hq-height', label: 'الطول', type: 'NUMBER', minValue: 40, maxValue: 230, unit: 'سم' },
      {
        id: 'hq-blood',
        label: 'فصيلة الدم',
        type: 'SELECT',
        options: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'لا أعرف'],
      },
      { id: 'hq-smoker', label: 'هل أنت مدخن؟', type: 'BOOLEAN', required: true },
      {
        id: 'hq-smoker-count',
        parentId: 'hq-smoker',
        showWhen: true,
        label: 'كم سيجارة في اليوم تقريبًا؟',
        type: 'NUMBER',
        minValue: 1,
        maxValue: 100,
        unit: 'سيجارة',
      },
    ],
  },
  {
    id: 'hs-2',
    title: 'التاريخ المرضي',
    description: null,
    questions: [
      { id: 'hq-chronic', label: 'هل تعاني من أمراض مزمنة؟', type: 'BOOLEAN', required: true },
      {
        id: 'hq-chronic-list',
        parentId: 'hq-chronic',
        showWhen: true,
        label: 'اذكر الأمراض المزمنة',
        helpText: 'مثل السكر، الضغط، أمراض القلب أو الغدة.',
        type: 'TEXT',
        required: true,
        multiline: true,
        placeholder: 'اكتب هنا...',
      },
      {
        id: 'hq-pressure',
        label: 'ضغط الدم عادةً',
        type: 'SELECT',
        options: ['طبيعي', 'مرتفع', 'منخفض', 'غير معروف'],
      },
      { id: 'hq-surgery', label: 'هل أجريت عمليات جراحية من قبل؟', type: 'BOOLEAN' },
      {
        id: 'hq-surgery-list',
        parentId: 'hq-surgery',
        showWhen: true,
        label: 'ما العمليات وتاريخها التقريبي؟',
        type: 'TEXT',
        multiline: true,
      },
    ],
  },
  {
    id: 'hs-3',
    title: 'الحساسية والأدوية',
    description: 'مهم جدًا قبل وصف أي علاج أو تخدير.',
    questions: [
      {
        id: 'hq-allergy',
        label: 'هل لديك حساسية من أي أدوية أو مواد؟',
        type: 'BOOLEAN',
        required: true,
      },
      {
        id: 'hq-allergy-list',
        parentId: 'hq-allergy',
        showWhen: true,
        label: 'ما نوع الحساسية؟',
        type: 'TEXT',
        required: true,
        placeholder: 'مثال: البنسلين',
      },
      {
        id: 'hq-meds',
        label: 'الأدوية التي تتناولها حاليًا',
        type: 'TEXT',
        multiline: true,
        placeholder: 'اسم الدواء والجرعة',
      },
      {
        id: 'hq-pregnant',
        label: 'هل يوجد حمل حاليًا؟',
        helpText: 'للسيدات فقط.',
        type: 'BOOLEAN',
      },
      {
        id: 'hq-pregnant-month',
        parentId: 'hq-pregnant',
        showWhen: true,
        label: 'في أي شهر؟',
        type: 'NUMBER',
        minValue: 1,
        maxValue: 9,
        unit: 'شهر',
      },
    ],
  },
  {
    id: 'hs-4',
    title: 'ملاحظات الفريق الطبي',
    description: 'تظهر للفريق فقط ولا يراها المريض.',
    questions: [
      {
        id: 'hq-anxiety',
        label: 'مستوى قلق المريض من العلاج',
        type: 'SELECT',
        audience: 'STAFF',
        options: ['منخفض', 'متوسط', 'مرتفع'],
      },
      {
        id: 'hq-anesthesia',
        label: 'يحتاج احتياطات خاصة في التخدير؟',
        type: 'BOOLEAN',
        audience: 'STAFF',
        required: true,
      },
      {
        id: 'hq-anesthesia-note',
        parentId: 'hq-anesthesia',
        showWhen: true,
        label: 'تفاصيل الاحتياطات',
        type: 'TEXT',
        audience: 'STAFF',
        multiline: true,
      },
      {
        id: 'hq-internal',
        label: 'ملاحظات داخلية',
        type: 'TEXT',
        audience: 'STAFF',
        multiline: true,
        placeholder: 'أي ملاحظة تهم الفريق',
      },
    ],
  },
];
