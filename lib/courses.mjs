// Courses: extra income next to the ads. Halal subjects only, nothing to do
// with betting, and priced by the visitor's own country.
export const COURSES = [
  {
    slug: 'match-analysis',
    hours: 4, level: { ar: 'مبتدئ', en: 'Beginner' },
    title: { ar: 'كيف تقرأ مباراة: التحليل من الصفر', en: 'How to read a match: analysis from zero' },
    summary: {
      ar: 'تعلّم أن تنظر إلى المباراة كما ينظر إليها المحلل: من يضغط، أين المساحات، ولماذا تغيّر المدرب في الدقيقة 60.',
      en: 'Learn to watch a match the way an analyst does: who presses, where the space is, and why the coach changed it at minute 60.',
    },
    lessons: {
      ar: ['البناء من الخلف: من يبدأ الهجمة', 'الضغط العالي ومتى يكون خطأً', 'المساحات بين الخطوط', 'قراءة التغييرات', 'تمرين: حلّل شوطاً كاملاً'],
      en: ['Build-up: who starts the attack', 'High pressing and when it is a mistake', 'The space between the lines', 'Reading substitutions', 'Exercise: analyse one full half'],
    },
  },
  {
    slug: 'football-stats',
    hours: 4, level: { ar: 'متوسط', en: 'Intermediate' },
    title: { ar: 'إحصاءات كرة القدم: ما يفيد وما يضلّل', en: 'Football stats: what helps and what misleads' },
    summary: {
      ar: 'الاستحواذ والتسديدات والأهداف المتوقعة: متى تقول الإحصاءة الحقيقة، ومتى تكون رقماً فارغاً.',
      en: 'Possession, shots and expected goals: when a number tells the truth, and when it says nothing.',
    },
    lessons: {
      ar: ['الاستحواذ ليس السيطرة', 'التسديدات وجودتها', 'الأهداف المتوقعة خطوة بخطوة', 'بناء لوحة إحصاءات لمباراة', 'تمرين: قارن مباراتين'],
      en: ['Possession is not control', 'Shots and shot quality', 'Expected goals step by step', 'Building a match dashboard', 'Exercise: compare two matches'],
    },
  },
  {
    slug: 'match-reports',
    hours: 3, level: { ar: 'مبتدئ', en: 'Beginner' },
    title: { ar: 'كتابة تقرير المباراة: من الاسم إلى الجملة الأخيرة', en: 'Writing a match report: from the team sheet to the last line' },
    summary: {
      ar: 'كيف تكتب تقريراً يقرأه الناس حتى النهاية: العنوان، الجملة الأولى، الأرقام، واللقطة التي تشرح كل شيء.',
      en: 'How to write a report people finish: the headline, the first sentence, the numbers, and the moment that explains it all.',
    },
    lessons: {
      ar: ['العنوان الذي لا يكذب', 'الجملة الأولى', 'الترتيب الزمني أم الفكرة أولاً', 'الأرقام داخل النص', 'تمرين: اكتب 400 كلمة'],
      en: ['A headline that does not lie', 'The first sentence', 'Chronology or idea first', 'Numbers inside prose', 'Exercise: write 400 words'],
    },
  },
  {
    slug: 'sports-content',
    hours: 5, level: { ar: 'متوسط', en: 'Intermediate' },
    title: { ar: 'صناعة المحتوى الرياضي: من ملاحظة إلى نشر', en: 'Sports content: from a note to a publish' },
    summary: {
      ar: 'كيف تنتج محتوى رياضياً يومياً بلا فريق: المصادر، السرعة، الدقة، والصياغة لكل منصة.',
      en: 'How to produce daily sports content alone: sources, speed, accuracy, and writing for each platform.',
    },
    lessons: {
      ar: ['من أين تأتي بالأخبار', 'التحقق قبل النشر', 'السرعة دون أخطاء', 'الكتابة لكل منصة', 'تمرين: يوم كامل'],
      en: ['Where the news comes from', 'Checking before publishing', 'Speed without errors', 'Writing for each platform', 'Exercise: one full day'],
    },
  },
];

// Four price tiers, not one price per country: the same course, priced by what
// the market can pay. Every amount is USD so PayPal and Payhip can both take it,
// and one Payhip product per tier carries the same files, so the number on the
// page is always the number charged.
export const TIERS = {
  t1: { usd: 29, countries: ['US', 'CA', 'GB', 'AU', 'EU', 'AE', 'SA', 'QA', 'KW'] },
  t2: { usd: 19, countries: ['TR', 'BR', 'MX', 'JO', 'ID', 'PH', 'ZA', 'MY'] },
  t3: { usd: 10, countries: ['MA', 'DZ', 'TN', 'EG', 'IN', 'CO', 'PE'] },
  t4: { usd: 8, countries: ['PK', 'NG', 'KE', 'BD', 'VN'] },
};
export const DEFAULT_TIER = 't1';

export const tierFor = (cc) => {
  if (!cc) return DEFAULT_TIER;
  const k = String(cc).toUpperCase();
  for (const [id, t] of Object.entries(TIERS)) if (t.countries.includes(k)) return id;
  return DEFAULT_TIER;
};

export const FALLBACK_PRICE = { currency: 'USD', amount: TIERS[DEFAULT_TIER].usd };

// Every course costs the same inside a tier: one product per tier, four in total.
export const priceFor = (cc) => ({ currency: 'USD', amount: TIERS[tierFor(cc)].usd });
export const coursePrice = (slug, cc) => priceFor(cc);


// Page wording for the editions that have courses so far (ar, en). The other
// editions get the section once its copy is translated, never in English.
export const COURSE_STR = {
  ar: {
    nav: 'الدورات',
    h1: 'دورات قصيرة في كرة القدم',
    lead: 'دورات عملية مكتوبة من عمل يومي في تغطية كرة القدم: تحليل المباراة، الإحصاءات، كتابة التقارير، وصناعة المحتوى. الدفع عبر PayPal، والسعر يُحدَّد حسب بلدك.',
    priceNote: 'السعر يظهر بعملة بلدك. اختر بلدك إن لم يكن صحيحاً:',
    buy: 'اشترِ الدورة',
    soon: 'الدفع يفتح قريباً. اترك بريدك عبر صفحة التواصل وسنبلغك عند الفتح.',
    curriculum: 'محتوى الدورة',
    lessons: 'دروس',
    hours: 'ساعات',
    level: 'المستوى',
    includes: 'ما تحصل عليه',
    includesList: ['وصول دائم إلى الدروس', 'ملفات تمارين قابلة للتنزيل', 'تحديثات مجانية عند إضافة دروس'],
    market: 'متاحة أيضاً على',
    afterPay: 'بعد الدفع نرسل رابط الدروس وملفات التمارين إلى البريد المسجّل في حساب PayPal الذي دفعت منه، خلال 24 ساعة. الدروس تُسلَّم يدوياً في الوقت الحالي، فاحتفظ برقم العملية.',
    buyNoJs: 'الدفع يحتاج JavaScript. أرسل إلينا عبر صفحة التواصل وسنرسل لك رابط دفع بديلاً.',
    allCourses: 'كل الدورات',
    checked: 'الأسعار محدّثة',
  },
  en: {
    nav: 'Courses',
    h1: 'Short courses in football',
    lead: 'Practical courses written from daily work covering football: match analysis, stats, match reports and content. Checkout through PayPal, and the price follows your country.',
    priceNote: 'The price shows in your country’s currency. Change the country if it is wrong:',
    buy: 'Buy the course',
    soon: 'Checkout opens shortly. Leave your email on the contact page and we will tell you when it does.',
    curriculum: 'What is inside',
    lessons: 'lessons',
    hours: 'hours',
    level: 'Level',
    includes: 'What you get',
    includesList: ['Permanent access to the lessons', 'Downloadable exercise sheets', 'Free updates when lessons are added'],
    market: 'Also listed on',
    afterPay: 'After payment we send the lessons and the exercise sheets to the email on the PayPal account you paid from, within 24 hours. Courses are delivered by hand for now, so keep your transaction number.',
    buyNoJs: 'Checkout needs JavaScript. Write to us through the contact page and we will send an alternative payment link.',
    allCourses: 'All courses',
    checked: 'Prices updated',
  },
};

export const COURSE_LANGS = ['ar', 'en'];
