/**
 * Dummy inbox dataset — TEMPORARY, see apis/mocks/router.ts.
 * Conversations are written as short scripts (`Line[]`) and expanded into
 * thread entries with timestamps counted back from the last message.
 */
import dayjs from 'dayjs';
import { Channel, MessageDelivery, NoteVisibility, SenderType } from '@/apis/@types/common';
import {
  ChatSession,
  ConversationReminder,
  Escalation,
  InboxLabel,
  MessageMetadata,
  MessageNote,
  QuickReply,
  SenderNumber,
  ThreadEntry,
  ThreadMessage,
  WhatsappTemplateOption,
} from '@/apis/services/inbox/types';
import { MEMBERS, PATIENTS, SeedMember } from '../seed';
import { placeholderFile, placeholderImage } from '../utils';

export const AI_AGENT_NAME = 'المساعد الذكي';
const AUDIO_URL = 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3';

// ---- labels, quick replies, templates, numbers -----------------------------

export const LABELS: InboxLabel[] = [
  { id: 'lbl-1', name: 'حجز جديد', color: 'green' },
  { id: 'lbl-2', name: 'استفسار أسعار', color: 'blue' },
  { id: 'lbl-3', name: 'متابعة بعد العملية', color: 'violet' },
  { id: 'lbl-4', name: 'شكوى', color: 'red' },
  { id: 'lbl-5', name: 'عميل مميز', color: 'amber' },
  { id: 'lbl-6', name: 'ليزر', color: 'pink' },
  { id: 'lbl-7', name: 'تأمين طبي', color: 'teal' },
  { id: 'lbl-8', name: 'دفع معلق', color: 'orange' },
];

export const QUICK_REPLIES: QuickReply[] = [
  {
    id: 'qr-1',
    title: 'ترحيب',
    content: 'أهلاً بحضرتك في عيادات نور الحياة 🌿 إزاي نقدر نساعدك النهارده؟',
    category: 'عام',
    mediaUrl: null,
    usageCount: 214,
  },
  {
    id: 'qr-2',
    title: 'مواعيد العمل',
    content: 'مواعيدنا يومياً من 10 صباحاً حتى 10 مساءً ما عدا الجمعة من 4 عصراً.',
    category: 'عام',
    mediaUrl: null,
    usageCount: 132,
  },
  {
    id: 'qr-3',
    title: 'العناوين',
    content:
      'فروعنا: مدينة نصر (12 شارع عباس العقاد)، المعادي (45 شارع 9)، الشيخ زايد (مول أركان).',
    category: 'عام',
    mediaUrl: null,
    usageCount: 98,
  },
  {
    id: 'qr-4',
    title: 'عرض الليزر',
    content: 'عرض الشهر: باقة ليزر 6 جلسات بـ 4500 جنيه بدل 5400 جنيه، العرض ساري لآخر الشهر.',
    category: 'عروض',
    mediaUrl: placeholderImage('qr-laser-offer', 720, 720),
    usageCount: 76,
  },
  {
    id: 'qr-5',
    title: 'باقة التنظيف السنوية',
    content: 'باقة التنظيف السنوية بـ 1500 جنيه وتشمل 3 جلسات تنظيف وتلميع وكشف دوري.',
    category: 'عروض',
    mediaUrl: null,
    usageCount: 41,
  },
  {
    id: 'qr-6',
    title: 'تأكيد الحجز',
    content: 'تم تأكيد حجز حضرتك ✅ برجاء الحضور قبل الموعد بـ 10 دقائق ومعاك البطاقة.',
    category: 'الحجوزات',
    mediaUrl: null,
    usageCount: 187,
  },
  {
    id: 'qr-7',
    title: 'تغيير الموعد',
    content: 'ممكن نغير الموعد لحضرتك، ياريت تبعتلنا اليوم والوقت المناسب وهنأكد فوراً.',
    category: 'الحجوزات',
    mediaUrl: null,
    usageCount: 63,
  },
  {
    id: 'qr-8',
    title: 'إلغاء الحجز',
    content: 'تم إلغاء الحجز، ولو حبيت تحجز تاني في أي وقت إحنا في الخدمة.',
    category: 'الحجوزات',
    mediaUrl: null,
    usageCount: 22,
  },
  {
    id: 'qr-9',
    title: 'طرق الدفع',
    content: 'الدفع كاش أو فيزا في العيادة، أو تحويل على إنستاباي أو فودافون كاش.',
    category: 'الدفع',
    mediaUrl: null,
    usageCount: 54,
  },
  {
    id: 'qr-10',
    title: 'التقسيط',
    content: 'متاح تقسيط العمليات والزراعة على 6 أو 12 شهر بدون فوائد مع بنوك مختارة.',
    category: 'الدفع',
    mediaUrl: null,
    usageCount: 17,
  },
  {
    id: 'qr-11',
    title: 'تعليمات بعد التنظيف',
    content: 'يفضل عدم الأكل أو الشرب لمدة ساعة بعد التنظيف، وتجنب المشروبات الملونة 24 ساعة.',
    category: 'تعليمات طبية',
    mediaUrl: null,
    usageCount: 29,
  },
  {
    id: 'qr-12',
    title: 'تعليمات قبل الليزر',
    content:
      'برجاء حلاقة المنطقة قبل الجلسة بيوم، وعدم التعرض للشمس أو استخدام مقشرات لمدة 3 أيام.',
    category: 'تعليمات طبية',
    mediaUrl: null,
    usageCount: 45,
  },
  {
    id: 'qr-13',
    title: 'طلب التقييم',
    content: 'نتمنى تكون الزيارة عجبتك 🙏 يسعدنا تقييمك لينا على جوجل.',
    category: null,
    mediaUrl: null,
    usageCount: 8,
  },
];

export const TEMPLATES: WhatsappTemplateOption[] = [
  {
    id: 'tpl-1',
    name: 'appointment_reminder',
    language: 'ar',
    body: 'مرحباً {{1}}، نذكرك بموعدك في عيادات نور الحياة يوم {{2}} الساعة {{3}}. للتأكيد رد بكلمة "نعم".',
    variableCount: 3,
  },
  {
    id: 'tpl-2',
    name: 'follow_up',
    language: 'ar',
    body: 'أهلاً {{1}}، حابين نطمن على حضرتك بعد زيارتك الأخيرة. لو عندك أي استفسار إحنا في الخدمة.',
    variableCount: 1,
  },
  {
    id: 'tpl-3',
    name: 'offer_announcement',
    language: 'ar',
    body: 'عرض خاص لعملاء نور الحياة: خصم {{1}} على {{2}} حتى {{3}}. احجز الآن بالرد على هذه الرسالة.',
    variableCount: 3,
  },
  {
    id: 'tpl-4',
    name: 'reopen_conversation',
    language: 'ar',
    body: 'مرحباً، نعتذر عن التأخير في الرد. هل ما زلت تحتاج المساعدة؟',
    variableCount: 0,
  },
];

export const SENDER_NUMBERS: SenderNumber[] = [
  { id: 'wa-1', phone: '+201001234567', label: 'الرقم الرئيسي', isDefault: true },
  { id: 'wa-2', phone: '+201112345678', label: 'فرع المعادي', isDefault: false },
];

// ---- conversation scripts ---------------------------------------------------

interface Line {
  who: 'U' | 'AI' | 'S' | 'NOTE';
  text: string;
  /** Staff/note author (defaults to the conversation's staff member). */
  by?: string;
  meta?: MessageMetadata;
  reaction?: string;
  /** `key` of an earlier line this message quotes. */
  key?: string;
  reply?: string;
  status?: MessageDelivery;
  notes?: { content: string; visibility: NoteVisibility; by?: string }[];
  /** Minutes since the previous line. */
  gap?: number;
  /** Starts a new chat session. */
  session?: boolean;
}

type Extra = Partial<Omit<Line, 'who' | 'text'>>;

const u = (text: string, extra: Extra = {}): Line => ({ who: 'U', text, ...extra });
const ai = (text: string, extra: Extra = {}): Line => ({ who: 'AI', text, ...extra });
const st = (text: string, extra: Extra = {}): Line => ({ who: 'S', text, ...extra });
const note = (text: string, extra: Extra = {}): Line => ({ who: 'NOTE', text, ...extra });

const HOUR = 60;
const NIGHT = 11 * HOUR;
const days = (n: number) => n * 24 * HOUR;

const image = (seed: string): Extra => ({
  meta: { type: 'image', mediaUrl: placeholderImage(seed, 720, 960), mimeType: 'image/jpeg' },
});
const voice = (durationSec: number): Extra => ({
  meta: { type: 'audio', mediaUrl: AUDIO_URL, mimeType: 'audio/ogg', durationSec },
});
const pdf = (fileName: string): Extra => ({
  meta: {
    type: 'document',
    mediaUrl: placeholderFile(fileName),
    mimeType: 'application/pdf',
    fileName,
  },
});
const sticker = (seed: string): Extra => ({
  meta: { type: 'sticker', mediaUrl: placeholderImage(seed, 200, 200), mimeType: 'image/webp' },
});
const location: Extra = { meta: { type: 'location' } };

// Reusable blocks -------------------------------------------------------------

const greeting = (gap?: number, session = false): Line[] => [
  u('السلام عليكم', { gap, session }),
  ai('وعليكم السلام ورحمة الله 🌿 أهلاً بحضرتك في عيادات نور الحياة، أقدر أساعدك إزاي؟'),
];

const directions = (): Line[] => [
  u('هو العنوان فين بالظبط؟'),
  ai('فرع مدينة نصر، 12 شارع عباس العقاد، الدور التالت فوق بنك مصر', location),
  ai('وفيه جراج قدام العمارة، ولو حضرتك جاي من المعادي فرعنا هناك في 45 شارع 9.'),
  u('', sticker('sticker-thanks')),
];

const payment = (): Line[] => [
  u('الدفع بيكون إزاي؟ ينفع فيزا؟'),
  ai('أيوه طبعاً، الدفع كاش أو فيزا في العيادة، أو إنستاباي وفودافون كاش.'),
  u('تمام كويس'),
];

// Long threads ------------------------------------------------------------------

const conv1Lines = (): Line[] => [
  ...greeting(undefined, true),
  u('كنت عايزة أسأل على جلسات الليزر لإزالة الشعر', { key: 'laser-q' }),
  ai('جلسة ليزر إزالة الشعر بـ 900 جنيه للمنطقة، وعندنا باقة 6 جلسات بـ 4500 جنيه بدل 5400.', {
    reply: 'laser-q',
  }),
  u('هو الليزر بيوجع؟'),
  ai('الجهاز عندنا فيه تبريد، فالإحساس بيكون خفيف جداً زي وخز بسيط، ومعظم العميلات بيكملوا عادي.'),
  u('طيب أنا بشرتي حساسة شوية، دي صورة للمنطقة', image('nourhan-skin')),
  ai('شكراً لحضرتك، هحول المحادثة لزميلتي عشان الدكتورة تشوف الصورة.'),
  note('العميلة عندها حساسية جلد، لازم كشف جلدية قبل أول جلسة', { by: 'رحاب عادل' }),
  st('أهلاً يا أستاذة نورهان، أنا هاني من خدمة العملاء 🌸', { gap: 9 }),
  st('الدكتورة منى شافت الصورة وبتقول محتاجين كشف جلدية الأول قبل الليزر عشان نحدد نوع الجهاز.', {
    gap: 14,
    notes: [
      {
        content: 'د. منى رشحت جهاز الدايود بدل الألكسندرايت',
        visibility: 'CLINIC',
        by: 'سمر جلال',
      },
    ],
  }),
  u('تمام، والكشف بكام؟'),
  st('الكشف بـ 400 جنيه، ولو كملتي الباقة بيتخصم من سعرها.', { key: 'price-ans' }),
  u('حلو أوي ده', { reaction: '👍' }),
  ...directions(),
  st('العفو، تحبي أحجزلك الكشف إمتى؟', { gap: 6 }),
  u('خليني أشوف مواعيدي وأرد عليكي', { gap: 5 }),
  u('صباح الخير، معلش اتأخرت في الرد', { gap: NIGHT }),
  st('صباح النور، ولا يهمك خالص 😊', { gap: 12 }),
  u('', voice(23)),
  st('تمام وصلت الرسالة الصوتية، يعني حضرتك عايزة الكشف وأول جلسة في نفس اليوم؟', {
    gap: 4,
  }),
  u('أيوه لو ينفع'),
  st('ينفع إن شاء الله لو الدكتورة وافقت بعد الكشف.'),
  st('ده ملف التعليمات قبل الجلسة', pdf('تعليمات_قبل_الليزر.pdf')),
  u('تمام هقراه'),
  st('ده كمان عرض الشهر للباقات', { ...image('laser-offer-banner'), gap: 3 }),
  st('لو حبيتي تحجزي الباقة كاملة النهارده ليكي جلسة هدية.', { status: 'FAILED' }),
  st('لو حبيتي تحجزي الباقة كاملة النهارده ليكي جلسة هدية.', { gap: 2 }),
  u('واو، هفكر وأقولك', { reply: 'price-ans', reaction: '❤️' }),
  ...payment(),
  note('اتصلت بيها وقالت هتأكد بعد ما تكلم والدتها', { by: 'هاني مراد', gap: 40 }),
  u('مساء الخير، أنا رجعت تاني', { gap: days(4), session: true }),
  ai('مساء النور يا أستاذة نورهان، نورتينا تاني 🌿 أقدر أساعدك في إيه؟'),
  u('عايزة أحجز الكشف والجلسة الأولى'),
  ai('تمام، المواعيد المتاحة النهارده الساعة 7 أو 8 مساءً في فرع مدينة نصر.'),
  u('لا النهارده صعب'),
  ai('ولا يهمك، تحبي أشوف يوم تاني؟'),
  u('ثانية واحدة', { gap: 30 }),
  u('أنا هبعتلك صورة الروشتة اللي الدكتور كتبهالي قبل كده', { gap: 2 }),
  u('', image('nourhan-prescription')),
  ai('وصلت، هضيفها لملف حضرتك عشان الدكتورة تطلع عليها.'),
  note('الروشتة فيها كريم كورتيزون، الدكتورة لازم تعرف قبل الجلسة', { by: 'رحاب عادل' }),
  u('بيكون فيه زحمة الصبح؟', { gap: 2 }),
  u('أنا ممكن أجي بدري قبل الشغل', { gap: 1 }),
  u('هل يوجد موعد متاح بكرة؟', { gap: 1 }),
];

const conv2Lines = (): Line[] => [
  u('مساء الخير، ده رقم عيادة الأسنان؟', { session: true }),
  ai('مساء النور 🌿 أيوه حضرتك، عيادات نور الحياة للأسنان والجلدية والتجميل.'),
  u('أنا عندي وجع جامد في ضرس العقل من يومين', { key: 'pain' }),
  ai('سلامتك ألف سلامة. تقدر تبعت صورة للمكان لو أمكن؟', { reply: 'pain' }),
  u('', image('wisdom-tooth')),
  u('ودي الأشعة اللي عملتها السنة اللي فاتت', pdf('أشعة_بانوراما_2025.pdf')),
  ai('شكراً، هحول لزميلي عشان الدكتور يراجع الأشعة.'),
  st('مساء الخير يا أستاذ أحمد، معاك وليد من عيادات نور الحياة', { gap: 18 }),
  st('الدكتور أحمد سامي شاف الأشعة وغالباً الضرس محتاج خلع جراحي.'),
  u('يا خبر، وده بيوجع؟'),
  st('بيتعمل ببنج موضعي ومش هتحس بحاجة إن شاء الله، والتعافي يومين تلاتة.'),
  u('طيب بكام؟'),
  st('الخلع الجراحي من 1200 لـ 1800 حسب حالة الضرس، والكشف 300 جنيه.'),
  u('تمام، والتأمين بيغطي؟'),
  st('بنتعامل مع أكسا ومصر للتأمين، ابعت صورة الكارنيه وهنتأكد.'),
  u('', image('insurance-card')),
  note('كارنيه أكسا ساري لحد 2027، محتاج موافقة مسبقة', { by: 'وليد شوقي' }),
  st('التأمين بيغطي 70% من الخلع، هنطلب الموافقة النهارده.', {
    notes: [{ content: 'طلبت الموافقة برقم 88213', visibility: 'PRIVATE' }],
  }),
  u('شكراً جداً', { reaction: '🙏' }),
  u('صباح الخير، فيه أخبار عن الموافقة؟', { gap: NIGHT + 40 }),
  st('صباح النور، الموافقة وصلت ✅ تحب تحجز إمتى؟', { gap: 25 }),
  u('', voice(41)),
  st('تمام، حجزتلك يوم الخميس الساعة 6 مساءً مع د. أحمد سامي في فرع مدينة نصر.'),
  u('تمام 👌'),
  ...directions(),
  st('العفو، ومتنساش تفطر كويس قبل الموعد.', { gap: 3 }),
  st('أهلاً يا أستاذ أحمد، حابين نطمن عليك بعد الخلع 🙏', { gap: days(3), session: true }),
  u('الحمد لله أحسن كتير، بس فيه ورم بسيط'),
  st('ده طبيعي في أول 3 أيام، كمادات تلج من بره و المضاد الحيوي في مواعيده.'),
  u('تمام، وهفك الغرز إمتى؟'),
  st('بعد أسبوع من الخلع، هبعتلك تذكير قبلها بيوم.'),
  u('', sticker('sticker-ok')),
  st('هل محتاج حاجة تانية؟', { gap: days(1) + 5 * HOUR }),
];

const conv3Lines = (): Line[] => [
  ...greeting(undefined, true),
  u('أنا عملت عملية شفط الدهون من أسبوعين وعايز أسأل على المتابعة'),
  ai('حمد الله على السلامة يا أستاذ محمود 🌿 هوصلك بفريق المتابعة حالاً.'),
  st('أهلاً يا أستاذ محمود، معاك سمر منسقة العمليات', { gap: 7, by: 'سمر جلال' }),
  st('إزيك دلوقتي؟ لابس المشد الطبي بانتظام؟', { by: 'سمر جلال' }),
  u('أيوه لابسه، بس فيه شوية كدمات لسه'),
  u('', image('postop-bruise')),
  st('ده طبيعي في الأسابيع الأولى، وهتختفي تدريجياً.', { by: 'سمر جلال', key: 'bruise' }),
  note('محتاج جلسة تصريف ليمفاوي، كلمت د. هشام', { by: 'سمر جلال' }),
  st('د. هشام البنا بيرشح 3 جلسات تصريف ليمفاوي.', { by: 'سمر جلال' }),
  u('والجلسة بكام؟'),
  st('الجلسات ضمن باقة العملية من غير أي تكلفة إضافية.', { by: 'سمر جلال' }),
  u('ممتاز', { reaction: '❤️' }),
  u('ممكن الجلسة الأولى يوم السبت؟'),
  st('تمام، السبت الساعة 2 الظهر في فرع الشيخ زايد.', { by: 'سمر جلال' }),
  st('ده موقع الفرع', { ...location, by: 'سمر جلال' }),
  u('مول أركان صح؟'),
  st('أيوه بالظبط، الدور التاني.', { by: 'سمر جلال' }),
  u('السلام عليكم، أنا خلصت أول جلسة', { gap: days(5), session: true }),
  ai('وعليكم السلام، حمد الله على السلامة. إزاي كانت الجلسة؟'),
  u('', voice(58)),
  ai('سعيدين إن الجلسة كانت مريحة 🌿 هبلغ الفريق بملاحظاتك.'),
  st('أهلاً يا أستاذ محمود، الجلسة التانية يوم الثلاثاء نفس الميعاد مناسب؟', {
    by: 'سمر جلال',
    gap: 30,
  }),
  u('مناسب جداً'),
  st('ده جدول الجلسات والتعليمات', { ...pdf('جدول_جلسات_التصريف.pdf'), by: 'سمر جلال' }),
  u('والكدمات خفت كتير الحمد لله', { reply: 'bruise' }),
  st('الحمد لله، استمر على المشد لحد ما الدكتور يقول.', { by: 'سمر جلال' }),
  u('أكيد إن شاء الله'),
  st('لو احتجت أي حاجة كلمنا في أي وقت 🙏', { by: 'سمر جلال', gap: 6 }),
  u('تمام، شكراً جزيلاً', { gap: 4 }),
];

const conv4Lines = (): Line[] => [
  u('أنا عايزة أشتكي من اللي حصل امبارح', { session: true, key: 'complaint' }),
  ai('آسفين جداً إن حضرتك اتضايقتي، ممكن توضحيلي حصل إيه؟', { reply: 'complaint' }),
  u('كان عندي حجز الساعة 5 واستنيت لحد 6 ونص'),
  u('ومحدش قالي أي حاجة'),
  ai('ده فعلاً غلط ومش مقبول، هصعّد الموضوع لمدير الفرع حالاً.'),
  note('تأخير ساعة ونص في فرع المعادي، الدكتور كان في عملية طارئة', { by: 'وليد شوقي' }),
  st('مساء الخير يا أستاذة مريم، معاكي وليد مدير فرع المعادي', { gap: 22, by: 'وليد شوقي' }),
  st('بعتذرلك جداً عن اللي حصل، الدكتور كان عنده حالة طارئة.', { by: 'وليد شوقي' }),
  u('كان المفروض حد يبلغني على الأقل'),
  st('عندك حق تماماً، وده تقصير مننا.', { by: 'وليد شوقي' }),
  st('كتعويض الجلسة الجاية هتكون مجاناً.', {
    by: 'وليد شوقي',
    notes: [{ content: 'موافقة الإدارة على جلسة مجانية', visibility: 'CLINIC', by: 'هاني مراد' }],
  }),
  u('ماشي، شكراً على الاهتمام'),
  u('', sticker('sticker-flower')),
  u('صباح الخير، عايزة أحجز الجلسة المجانية', { gap: NIGHT }),
  ai('صباح النور يا أستاذة مريم 🌿 تحبي يوم إيه؟'),
  u('الإثنين الجاي بعد العصر'),
  ai('متاح الساعة 4 أو 5:30، أنهي أنسب؟'),
  u('4 تمام'),
  st('تم الحجز يوم الإثنين الساعة 4 مع د. سارة الشريف ✅', { by: 'وليد شوقي' }),
  u('شكراً', { reaction: '👍' }),
  u('السلام عليكم', { gap: days(2), session: true }),
  u('أنا في الطريق بس هتأخر ربع ساعة'),
  ai('ولا يهمك، هبلغ الاستقبال إن حضرتك جاية.'),
  u('', voice(15)),
  ai('تمام، الدكتورة مستنياكي.'),
  u('مساء الخير، الجلسة كانت ممتازة', { gap: 3 * HOUR }),
  u('بس عندي سؤال عن الكريم اللي الدكتورة كتبته'),
  u('', image('cream-box')),
  ai('ده كريم مرطب، بيتحط مرتين في اليوم بعد الغسيل.'),
  u('وينفع أستخدمه مع واقي الشمس؟'),
  ai('هسأل الدكتورة وأرد على حضرتك.'),
  note('محتاجين رد الدكتورة سارة على سؤال الكريم + واقي الشمس', { by: 'وليد شوقي' }),
  st('الدكتورة بتقول ينفع، الكريم الأول وبعده بربع ساعة الواقي.', {
    gap: 50,
    by: 'وليد شوقي',
  }),
  u('تمام، بس لسه حاسة إن فيه احمرار بسيط', { gap: 20 }),
  u('ده طبيعي؟'),
  u('عايزة أكلم الدكتورة نفسها لو سمحت'),
];

// Short threads -------------------------------------------------------------------

const pricingThread = (service: string, price: string, last: Line[]): Line[] => [
  ...greeting(undefined, true),
  u(`بكام ${service}؟`),
  ai(`سعر ${service} ${price} جنيه، وفيه عروض على الباقات. تحب أحجزلك؟`),
  ...last,
];

const bookingThread = (doctor: string, last: Line[]): Line[] => [
  u('مساء الخير، عايز أحجز كشف', { session: true }),
  ai('مساء النور 🌿 تحب الكشف في أنهي تخصص؟'),
  u('أسنان'),
  ai(`متاح مع ${doctor} بكرة الساعة 6 أو 7 مساءً.`),
  u('الساعة 7 لو سمحت'),
  st('تم الحجز ✅ برجاء الحضور قبل الموعد بـ 10 دقائق.'),
  ...last,
];

// ---- conversation specs -------------------------------------------------------

interface ConversationSpec {
  id: string;
  channel: Channel;
  /** Seed patient linked to the contact. */
  patientId?: string;
  /** Contact name / phone for numbers that aren't patients. */
  whatsappName?: string | null;
  whatsappPhone?: string;
  /** Website visitor with an account (WEB channel). */
  webUser?: boolean;
  /** ClinicMember id. */
  assigneeId?: string;
  pinned?: boolean;
  labelIds?: string[];
  unread?: number;
  /** Minutes between now and the last line. */
  endMinutesAgo: number;
  lines: Line[];
  escalation?: string | null;
  resolvedEscalation?: boolean;
  reminders?: { inHours: number; note: string | null; visibility: NoteVisibility }[];
  windowExpired?: boolean;
  twoNumbers?: boolean;
  aiEnabled?: boolean;
}

const SPECS: ConversationSpec[] = [
  {
    id: 'conv-1',
    channel: 'WHATSAPP',
    patientId: 'pt-4',
    assigneeId: 'mem-1',
    pinned: true,
    labelIds: ['lbl-1', 'lbl-6'],
    unread: 3,
    endMinutesAgo: 6,
    lines: conv1Lines(),
    reminders: [{ inHours: 2, note: 'أكد موعد بكرة مع نورهان', visibility: 'PRIVATE' }],
    twoNumbers: true,
    aiEnabled: true,
  },
  {
    id: 'conv-2',
    channel: 'WHATSAPP',
    whatsappName: 'أحمد سمير',
    whatsappPhone: '+201283456712',
    assigneeId: 'mem-3',
    labelIds: ['lbl-7'],
    endMinutesAgo: days(1) + 9 * HOUR,
    lines: conv2Lines(),
    windowExpired: true,
    reminders: [{ inHours: 30, note: 'تذكير بفك الغرز', visibility: 'CLINIC' }],
  },
  {
    id: 'conv-3',
    channel: 'WHATSAPP',
    patientId: 'pt-3',
    assigneeId: 'mem-4',
    labelIds: ['lbl-3', 'lbl-5'],
    unread: 1,
    endMinutesAgo: 95,
    lines: conv3Lines(),
    twoNumbers: true,
    aiEnabled: true,
  },
  {
    id: 'conv-4',
    channel: 'WHATSAPP',
    patientId: 'pt-6',
    assigneeId: 'mem-3',
    pinned: true,
    labelIds: ['lbl-4'],
    unread: 3,
    endMinutesAgo: 18,
    lines: conv4Lines(),
    escalation: 'العميلة طالبة تكلم الدكتورة مباشرة بخصوص احمرار بعد الجلسة',
    aiEnabled: false,
  },
  {
    id: 'conv-5',
    channel: 'WEB',
    patientId: 'pt-1',
    webUser: true,
    unread: 2,
    endMinutesAgo: 25,
    labelIds: ['lbl-2'],
    lines: pricingThread('تبييض الأسنان بالليزر', '2500', [
      u('هو بيقعد قد إيه؟'),
      u('وهل فيه ضمان؟'),
    ]),
    aiEnabled: true,
  },
  {
    id: 'conv-6',
    channel: 'WHATSAPP',
    whatsappName: 'Mona 🌸',
    whatsappPhone: '+201145678923',
    unread: 1,
    endMinutesAgo: 41,
    labelIds: ['lbl-6'],
    lines: pricingThread('باقة الليزر', '4500', [u('هل فيه عرض للمناطق الكاملة؟')]),
    aiEnabled: true,
  },
  {
    id: 'conv-7',
    channel: 'WHATSAPP',
    patientId: 'pt-9',
    assigneeId: 'mem-2',
    endMinutesAgo: 70,
    lines: bookingThread('د. أحمد سامي', [
      u('تمام شكراً', { reaction: '👍' }),
      st('العفو، في انتظارك 🌿', { status: 'QUEUED' }),
    ]),
  },
  {
    id: 'conv-8',
    channel: 'WHATSAPP',
    patientId: 'pt-12',
    assigneeId: 'mem-2',
    unread: 1,
    endMinutesAgo: 2 * HOUR,
    labelIds: ['lbl-8'],
    lines: [
      ...greeting(undefined, true),
      u('أنا حولت المبلغ على إنستاباي'),
      u('', image('instapay-receipt')),
    ],
    reminders: [{ inHours: -3, note: 'مراجعة التحويل مع الحسابات', visibility: 'CLINIC' }],
  },
  {
    id: 'conv-9',
    channel: 'WHATSAPP',
    whatsappName: null,
    whatsappPhone: '+201067891234',
    unread: 1,
    endMinutesAgo: 3 * HOUR,
    lines: [u('ممكن أعرف مواعيد العيادة يوم الجمعة؟', { session: true })],
    aiEnabled: true,
  },
  {
    id: 'conv-10',
    channel: 'WHATSAPP',
    patientId: 'pt-15',
    assigneeId: 'mem-5',
    endMinutesAgo: 4 * HOUR,
    lines: [
      u('دكتور، الحشو اللي عملته وقع', { session: true }),
      u('', image('filling')),
      st('سلامتك، تعالى بكرة الساعة 11 وهنعيده من غير تكلفة.', { by: 'د. أحمد سامي' }),
      u('تمام يا دكتور شكراً'),
      st('في انتظارك', { by: 'د. أحمد سامي' }),
    ],
  },
  {
    id: 'conv-11',
    channel: 'WEB',
    endMinutesAgo: 5 * HOUR,
    unread: 1,
    lines: [
      u('مرحبا، هل تقدمون جلسات علاج طبيعي للظهر؟', { session: true }),
      ai('أهلاً بحضرتك 🌿 أيوه، جلسة العلاج الطبيعي بـ 350 جنيه وباقة 10 جلسات بـ 3000.'),
      u('هل يوجد أخصائية سيدات؟'),
    ],
    aiEnabled: true,
  },
  {
    id: 'conv-12',
    channel: 'WHATSAPP',
    patientId: 'pt-2',
    assigneeId: 'mem-1',
    labelIds: ['lbl-5'],
    endMinutesAgo: 6 * HOUR,
    lines: [
      ...greeting(undefined, true),
      u('عايزة أجدد باقة نضارة البشرة'),
      st('أكيد يا أستاذة فاطمة، الباقة بـ 5000 وليكي خصم 10% كعميلة مميزة 🌸', {
        by: 'هاني مراد',
      }),
      u('حلو جداً، احجزيلي', { reaction: '❤️' }),
      st('تم ✅ أول جلسة يوم الأحد الساعة 3.', { by: 'هاني مراد' }),
    ],
  },
  {
    id: 'conv-13',
    channel: 'WHATSAPP',
    whatsappName: 'Karim',
    whatsappPhone: '+201556789012',
    unread: 2,
    endMinutesAgo: 8 * HOUR,
    labelIds: ['lbl-2'],
    lines: pricingThread('زراعة سن', '12000', [u('فيه تقسيط؟'), u('', voice(12))]),
    escalation: null,
    aiEnabled: true,
  },
  {
    id: 'conv-14',
    channel: 'WHATSAPP',
    patientId: 'pt-18',
    endMinutesAgo: 10 * HOUR,
    lines: [
      u('شكراً على المتابعة', { session: true }),
      ai('العفو يا أستاذة ندى، نتمنى لك الشفاء العاجل 🙏'),
    ],
  },
  {
    id: 'conv-15',
    channel: 'WHATSAPP',
    patientId: 'pt-21',
    assigneeId: 'mem-2',
    unread: 1,
    endMinutesAgo: 13 * HOUR,
    lines: [
      ...bookingThread('د. كريم فؤاد', []),
      u('ممكن أغير الميعاد لبعد بكرة؟', { gap: 5 * HOUR }),
    ],
    reminders: [{ inHours: 20, note: null, visibility: 'PRIVATE' }],
  },
  {
    id: 'conv-16',
    channel: 'WHATSAPP',
    whatsappName: 'أم يوسف',
    whatsappPhone: '+201098765432',
    endMinutesAgo: days(1),
    lines: [
      u('ابني عنده 8 سنين وسنانه محتاجة متابعة، فيه دكتور أطفال؟', { session: true }),
      ai('أيوه، د. ياسمين حسن متخصصة في أسنان الأطفال. تحبي أحجزلك؟'),
      u('أيوه يوم السبت'),
      st('تم الحجز يوم السبت الساعة 12 الظهر ✅'),
    ],
    twoNumbers: true,
  },
  {
    id: 'conv-17',
    channel: 'WHATSAPP',
    patientId: 'pt-24',
    assigneeId: 'mem-6',
    labelIds: ['lbl-3'],
    endMinutesAgo: days(1) + 3 * HOUR,
    lines: [
      st('أهلاً يا أستاذة إيمان، حابين نطمن عليكي بعد الجلسة 🌿', {
        session: true,
        by: 'د. منى عبد الرحمن',
      }),
      u('الحمد لله تمام، فيه احمرار خفيف بس'),
      st('ده طبيعي لمدة يومين، استخدمي الكريم المهدئ.', { by: 'د. منى عبد الرحمن' }),
      u('', sticker('sticker-heart')),
    ],
  },
  {
    id: 'conv-18',
    channel: 'WEB',
    patientId: 'pt-7',
    webUser: true,
    endMinutesAgo: days(1) + 6 * HOUR,
    lines: pricingThread('استشارة التغذية', '300', [
      u('تمام هحجز من الموقع'),
      ai('ممتاز، لو احتجت أي مساعدة أنا هنا 🌿'),
    ]),
    aiEnabled: true,
  },
  {
    id: 'conv-19',
    channel: 'WHATSAPP',
    patientId: 'pt-10',
    assigneeId: 'mem-1',
    unread: 1,
    endMinutesAgo: days(2),
    labelIds: ['lbl-8'],
    lines: [
      u('ممكن فاتورة الزيارة اللي فاتت؟', { session: true }),
      st('أكيد، اتفضلي', { ...pdf('فاتورة_INV-2041.pdf'), by: 'هاني مراد' }),
      u('الفاتورة ناقصة اسم الشركة'),
    ],
    escalation: 'الفاتورة محتاجة تعديل من الحسابات',
  },
  {
    id: 'conv-20',
    channel: 'WHATSAPP',
    whatsappName: 'Dr. Tamer',
    whatsappPhone: '+201223344556',
    endMinutesAgo: days(2) + 4 * HOUR,
    lines: [
      u('Hello, I am a dentist and I want to refer a patient for implants', { session: true }),
      ai('أهلاً دكتور، يسعدنا التعاون. ممكن تبعت بيانات الحالة؟'),
      u('', pdf('Referral_letter.pdf')),
      st('وصلت، د. أحمد سامي هيتواصل مع حضرتك.'),
    ],
    resolvedEscalation: true,
  },
  {
    id: 'conv-21',
    channel: 'WHATSAPP',
    patientId: 'pt-13',
    endMinutesAgo: days(3),
    lines: [...greeting(undefined, true), ...directions(), ai('العفو 🌿')],
    aiEnabled: true,
  },
  {
    id: 'conv-22',
    channel: 'WHATSAPP',
    patientId: 'pt-27',
    assigneeId: 'mem-2',
    endMinutesAgo: days(3) + 5 * HOUR,
    lines: [
      ...bookingThread('د. أحمد سامي', [
        u('معلش هلغي الحجز، عندي ظرف'),
        st('ولا يهمك، تم إلغاء الحجز، ولو حبيت تحجز تاني إحنا في الخدمة.'),
      ]),
    ],
  },
  {
    id: 'conv-23',
    channel: 'WEB',
    endMinutesAgo: days(4),
    lines: [
      u('هل يمكن الحجز أونلاين؟', { session: true }),
      ai('أيوه، من صفحة الحجز في الموقع تقدر تختار الخدمة والدكتور والميعاد.'),
    ],
    aiEnabled: true,
  },
  {
    id: 'conv-24',
    channel: 'WHATSAPP',
    patientId: 'pt-5',
    unread: 1,
    endMinutesAgo: days(4) + 2 * HOUR,
    lines: [u('', { session: true, ...voice(34) })],
  },
  {
    id: 'conv-25',
    channel: 'WHATSAPP',
    whatsappName: 'سارة',
    whatsappPhone: '+201011223344',
    labelIds: ['lbl-6', 'lbl-2'],
    endMinutesAgo: days(5),
    lines: pricingThread('جلسة الليزر', '900', [...payment(), ai('في انتظارك 🌸')]),
    aiEnabled: true,
  },
  {
    id: 'conv-26',
    channel: 'WHATSAPP',
    patientId: 'pt-16',
    assigneeId: 'mem-4',
    endMinutesAgo: days(6),
    lines: [
      st('أهلاً يا أستاذة سلمى، دي التعليمات قبل عملية تجميل الأنف', {
        session: true,
        by: 'سمر جلال',
        ...pdf('تعليمات_ما_قبل_العملية.pdf'),
      }),
      u('تمام شكراً جداً'),
      note('المريضة صايمة من 12 بالليل، العملية 9 الصبح', { by: 'سمر جلال' }),
    ],
    reminders: [{ inHours: 48, note: 'متابعة بعد العملية بيومين', visibility: 'CLINIC' }],
  },
  {
    id: 'conv-27',
    channel: 'WHATSAPP',
    whatsappName: 'Hossam',
    whatsappPhone: '+201577889900',
    endMinutesAgo: days(8),
    lines: [
      u('عايز أعرف سعر حقن البوتوكس', { session: true }),
      ai('السعر بيتحدد بعد الكشف حسب عدد الوحدات، الكشف بـ 400 جنيه.'),
    ],
    aiEnabled: true,
  },
  {
    id: 'conv-28',
    channel: 'WHATSAPP',
    patientId: 'pt-20',
    assigneeId: 'mem-3',
    endMinutesAgo: days(10),
    lines: [
      u('العلاج الطبيعي فرق معايا جداً الحمد لله', { session: true }),
      st('ألف سلامة، سعداء جداً بده 🙏', { by: 'وليد شوقي' }),
      u('', sticker('sticker-smile')),
    ],
  },
  {
    id: 'conv-29',
    channel: 'WEB',
    patientId: 'pt-25',
    webUser: true,
    endMinutesAgo: days(12),
    lines: [
      u('الموقع مش بيقبل الدفع بالفيزا', { session: true }),
      ai('آسفين على كده، تقدر تدفع في العيادة أو بإنستاباي. هبلغ الفريق التقني.'),
    ],
  },
  {
    id: 'conv-30',
    channel: 'WHATSAPP',
    patientId: 'pt-29',
    endMinutesAgo: days(15),
    lines: [
      ...greeting(undefined, true),
      u('هل عندكم أخصائي تغذية للأطفال؟'),
      ai('أيوه، استشارة التغذية بـ 300 جنيه ومتابعة 150 جنيه.'),
      u('تمام شكراً'),
    ],
  },
];

// ---- expansion --------------------------------------------------------------

export interface MockConversation {
  id: string;
  channel: Channel;
  userId: string | null;
  userName: string | null;
  whatsappPhone: string | null;
  whatsappName: string | null;
  patientId: string | null;
  assignee: SeedMember | null;
  isPinned: boolean;
  labelIds: string[];
  unreadCount: number;
  sessions: ChatSession[];
  /** All escalations, resolved ones included. */
  escalations: Escalation[];
  /** All reminders, done ones included. */
  reminders: ConversationReminder[];
  windowExpired: boolean;
  senderNumbers: SenderNumber[];
  /** Oldest first. */
  entries: ThreadEntry[];
}

const DEFAULT_GAPS = [1, 2, 3, 1, 4, 2, 5, 1];
const senderFor = (who: Line['who']): SenderType =>
  who === 'U' ? 'USER' : who === 'AI' ? 'AGENT' : 'ADMIN';

function expand(spec: ConversationSpec): MockConversation {
  const patient = spec.patientId ? PATIENTS.find((p) => p.id === spec.patientId) : undefined;
  const assignee = spec.assigneeId ? (MEMBERS.find((m) => m.id === spec.assigneeId) ?? null) : null;
  const staffName = assignee?.fullName ?? 'رحاب عادل';
  const numbers = spec.twoNumbers ? SENDER_NUMBERS : SENDER_NUMBERS.slice(0, 1);
  const isWeb = spec.channel === 'WEB';

  // Timestamps, counted back from the last line.
  const end = dayjs().subtract(spec.endMinutesAgo, 'minute');
  const times: dayjs.Dayjs[] = new Array(spec.lines.length);
  for (let i = spec.lines.length - 1; i >= 0; i--) {
    if (i === spec.lines.length - 1) times[i] = end;
    else {
      const next = spec.lines[i + 1];
      const gap = next.gap ?? DEFAULT_GAPS[(i + spec.id.length) % DEFAULT_GAPS.length];
      times[i] = times[i + 1].subtract(gap, 'minute');
    }
  }

  const sessions: ChatSession[] = [];
  const entries: ThreadEntry[] = [];
  const byKey = new Map<string, ThreadMessage>();
  let sessionId: string | null = null;
  let msgIndex = 0;

  spec.lines.forEach((line, i) => {
    const createdAt = times[i].toISOString();
    if (line.session || !sessionId) {
      sessionId = `${spec.id}-s${sessions.length + 1}`;
      sessions.push({
        id: sessionId,
        startedAt: createdAt,
        expiresAt: times[i].add(24, 'hour').toISOString(),
        aiEnabled: true,
      });
    }
    if (line.who === 'NOTE') {
      entries.push({
        entryType: 'NOTE',
        id: `${spec.id}-n${i}`,
        authorName: line.by ?? staffName,
        content: line.text,
        createdAt,
      });
      return;
    }
    msgIndex++;
    const senderType = senderFor(line.who);
    const meta: MessageMetadata | null =
      line.meta || line.reaction
        ? {
            ...(line.meta ?? { type: 'text' }),
            caption: line.meta && line.text ? line.text : null,
            reaction: line.reaction ?? null,
          }
        : null;
    const quoted = line.reply ? byKey.get(line.reply) : undefined;
    const message: ThreadMessage = {
      entryType: 'MESSAGE',
      id: `${spec.id}-m${msgIndex}`,
      sessionId,
      senderType,
      senderName:
        senderType === 'AGENT'
          ? AI_AGENT_NAME
          : senderType === 'ADMIN'
            ? (line.by ?? staffName)
            : null,
      content: line.text,
      metadata: meta,
      isRead: true,
      createdAt,
      deliveryStatus: line.status ?? 'SENT',
      replyTo: quoted
        ? { id: quoted.id, content: quoted.content, senderType: quoted.senderType }
        : null,
      notes: (line.notes ?? []).map((n, j): MessageNote => ({
        id: `${spec.id}-m${msgIndex}-note${j}`,
        authorName: n.by ?? staffName,
        content: n.content,
        visibility: n.visibility,
        createdAt: times[i].add(5, 'minute').toISOString(),
      })),
      fromNumber: !isWeb && spec.twoNumbers && senderType !== 'USER' ? numbers[i % 2].phone : null,
      toNumber: !isWeb && spec.twoNumbers && senderType === 'USER' ? numbers[i % 2].phone : null,
    };
    if (line.key) byKey.set(line.key, message);
    entries.push(message);
  });

  // The last `unread` patient messages are unread.
  let unread = spec.unread ?? 0;
  for (let i = entries.length - 1; i >= 0 && unread > 0; i--) {
    const entry = entries[i];
    if (entry.entryType === 'MESSAGE' && entry.senderType === 'USER') {
      entry.isRead = false;
      unread--;
    }
  }
  const current = sessions.at(-1);
  if (current) current.aiEnabled = spec.aiEnabled ?? false;

  const escalations: Escalation[] = [];
  if (spec.escalation !== undefined) {
    escalations.push({
      id: `${spec.id}-esc1`,
      reason: spec.escalation,
      createdAt: end.subtract(10, 'minute').toISOString(),
      resolvedAt: null,
    });
  }
  if (spec.resolvedEscalation) {
    escalations.push({
      id: `${spec.id}-esc0`,
      reason: 'تحويل حالة من طبيب خارجي',
      createdAt: end.subtract(2, 'hour').toISOString(),
      resolvedAt: end.toISOString(),
    });
  }

  return {
    id: spec.id,
    channel: spec.channel,
    userId: isWeb && spec.webUser && patient ? `user-${patient.id}` : null,
    userName: isWeb && spec.webUser && patient ? patient.fullName : null,
    whatsappPhone: isWeb ? null : (spec.whatsappPhone ?? patient?.phone ?? null),
    whatsappName: isWeb
      ? null
      : spec.whatsappName !== undefined
        ? spec.whatsappName
        : (patient?.fullName ?? null),
    patientId: spec.patientId ?? null,
    assignee,
    isPinned: !!spec.pinned,
    labelIds: spec.labelIds ?? [],
    unreadCount: spec.unread ?? 0,
    sessions,
    escalations,
    reminders: (spec.reminders ?? []).map((r, j) => ({
      id: `${spec.id}-rem${j + 1}`,
      dueAt: dayjs().add(r.inHours, 'hour').toISOString(),
      note: r.note,
      visibility: r.visibility,
      doneAt: null,
    })),
    windowExpired: !!spec.windowExpired,
    senderNumbers: isWeb ? [] : numbers,
    entries,
  };
}

export const CONVERSATIONS: MockConversation[] = SPECS.map(expand);
