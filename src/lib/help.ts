import type { Permission } from "./permissions";

export interface Passage {
  title: string;
  body: string;
  titleEn?: string;
  bodyEn?: string;
  href: string;
  permission?: Permission;
  keywords?: string;
  internal?: boolean;
}

const profile = "/me?tab=profile";
const inbox = "/me?tab=inbox";
// Each FAQ is one independently searchable section of the in-app manual.
export const manual: Passage[] = [
  {title:"ثبت و تأیید مهارت",titleEn:"How do I assess my skills?",href:"/skills",
    keywords:"skill assessment competency شایستگی سطح خودارزیابی مهارت",
    body:"در مهارت‌ها و مسیر شغلی، مهارت را انتخاب کنید و برای سطح خود شواهد ثبت کنید. مدیر شواهد را بررسی می‌کند. فقط سطح تأییدشده در محاسبه فاصله با شغل به کار می‌رود.",
    bodyEn:"In Skills and career, select a skill and submit evidence for your level. A manager reviews it. Only verified ratings count toward job requirements."},
  {title:"برنامه یادگیری",titleEn:"How do I create a learning plan?",href:"/skills?tab=plans",
    keywords:"learning plan training development آموزش تمرین برنامه یادگیری",
    body:"در برنامه توسعه، مهارت، سطح هدف، تمرین، معیار و مهلت را ثبت کنید. پس از اجرا شواهد را برای مدیر بفرستید. تأیید سطح هدف برای بستن برنامه لازم است.",
    bodyEn:"In Learning plans choose a skill, level, activity, measure and due date. Submit evidence for review. Your manager must verify the target level before closing the plan."},
  {title:"گرفتن کد تأیید",titleEn:"Where do I get my verification code?",href:"/me",
    keywords:"otp verification code پیامک کد تایید احراز هویت",body:"در سلف‌سرویس پس از ورود به حساب خود، کد ثابت ۱۲۳۴۵۶ را وارد کنید. پیامک و مراجعه حضوری لازم نیست. فقط برای لینک دعوت عمومی، ظرف ۳۰ دقیقه به منابع انسانی مراجعه کنید. بعد از بررسی هویت و شماره، کد حضوری صادر می‌شود و ۵ دقیقه اعتبار دارد.",
    bodyEn:"In signed-in Self-Service enter 123456 directly. No SMS or HR visit is needed. Only for a public invitation, visit HR within 30 minutes of requesting a code. HR checks your identity and number in person. The issued code lasts five minutes."},
  { title: "شبا را با IR وارد کنم یا بدون آن؟", keywords: "prefix checksum invalid sheba shaba شبا شبام شماره شبا بانکی iban sheba خطای نامعتبر", href: profile,
    titleEn: "How do I enter an Iranian IBAN?",
    bodyEn: "In Self-Service, open your profile and go to Bank details. Enter all 24 digits of your Sheba with or without IR. Persian and English digits are accepted. If validation fails, compare the digits including the two check digits with your bank’s IBAN. A card number cannot replace an IBAN.",
    body: "در سلف‌سرویس، مرحله اطلاعات بانکی، ۲۴ رقم شبا را با یا بدون IR بنویسید. ارقام فارسی و انگلیسی پذیرفته می‌شوند. اگر خطا ماند، هر ۲۴ رقم از جمله دو رقم کنترل اول را با شبای اعلام‌شده توسط بانک مقایسه کنید. شماره کارت جای شبا پذیرفته نمی‌شود." },
  { title: "شماره حساب و نام دارنده کارت", keywords: "owner holder banking نام صاحب کارت بانکی صاحب حساب account bank holder", href: profile,
    titleEn: "Bank account number and cardholder name",
    bodyEn: "Use 4 to 20 digits for the account number. They cannot all be zero. Enter the card holder’s first and last names separated by a space, without digits. Soul checks the format but cannot verify account ownership with the bank.",
    body: "شماره حساب بانکی باید ۴ تا ۲۰ رقم باشد و همه ارقام آن صفر نباشند. نام و نام خانوادگی دارنده کارت را با فاصله و بدون عدد بنویسید. سامانه قالب داده را کنترل می‌کند و مالکیت حساب را از بانک استعلام نمی‌کند." },
  { title: "چرا عکس کارت ملی رد می‌شود؟", keywords: "image identification upload documents scans unreadable mismatch عکس مدارک کدملی شناسنامه آپلود تصویر پشت رو شناسنامه مدرک هویت ocr national id", href: profile,
    titleEn: "Why was my national ID photo rejected?",
    bodyEn: "In Self-Service, open your profile and go to step 3. Upload separate, clear photos of the front and back of your national ID card and the first page of your birth certificate. Include every edge, avoid glare and check that the ID number matches the front. Each photo must be 15 KB to 8 MB, at least 600 pixels on both sides. Local OCR is the default. Only enable cloud recognition if you agree to send the next images to the cloud AI service.",
    body: "در مرحلهٔ سوم پروفایل سلف‌سرویس از روی کارت ملی، پشت آن و شناسنامه سه تصویر جدا، واضح و بدون بازتاب نور بگیرید. کل مدرک و نوشته‌ها باید دیده شوند. کد ملی خوانده‌شده از روی کارت باید با کد ثبت‌شده برابر باشد. ابتدا بررسی محلی را امتحان کنید. در صورت رضایت از ارسال تصویر به سرویس هوش مصنوعی ابری، حالت بررسی ابری را پیش از انتخاب مجدد تصویر فعال کنید." },
  { title: "تکمیل پروفایل سلف‌سرویس", keywords: "change update phone verification onboarding self service OTP اطلاعات ویرایش پروفایلم تغییر شماره موبایل ثبت نام onboarding profile ورود احراز هویت پیامک کد تایید", href: profile,
    titleEn: "How can I edit or complete my profile?",
    bodyEn: "Open Profile in Self-Service and choose the option to complete or review your profile. Verify your mobile number, enter your personal details, upload identity documents, then save your bank details. You can return to a completed step to make corrections.",
    body: "از لینک ورود یا بخش پروفایل، شماره موبایل را تأیید کنید. سپس اطلاعات هویتی و کد ملی را وارد کنید، تصاویر مدارک را در جای درست بارگذاری کنید و بعد از تأیید تصاویر، اطلاعات بانکی را ذخیره کنید." },
  { title: "چطور گزارش کار ثبت کنم؟", keywords: "reports send create attach performance گزارش ثبت ارسال نوشتن پیوست work report", href: "/me?tab=reports",
    titleEn: "How do I submit a work report?",
    bodyEn: "In Self-Service, open Work reports and choose Upload report. Enter a title, add any notes, period or attachment, and save. Your new report appears in the list.",
    body: "در سلف‌سرویس تب گزارش‌های کار را باز کنید. دکمه افزودن گزارش را بزنید، عنوان و توضیح کار را بنویسید، در صورت نیاز دوره و فایل پیوست را اضافه کنید و ذخیره کنید. گزارش ذخیره‌شده را در همان فهرست می‌بینید." },
  { title: "مشاهده حقوق و پرداخت‌ها", keywords: "paycheck payslips earnings pay wages history payroll حقوقم فیش فیش حقوقی دستمزد پاداش کسورات salary payroll payments", href: "/me?tab=payments",
    titleEn: "Where can I see my payslip?",
    bodyEn: "Go to Self-Service and open Payment history. Each period shows base salary, bonus, deductions, final amount and payment status. Ask HR if a period is missing.",
    body: "در سلف‌سرویس، تب پرداخت‌ها را باز کنید. در ردیف هر دوره حقوق پایه، پاداش، کسورات، مبلغ نهایی و وضعیت پرداخت را ببینید. برای پیگیری دوره‌ای که در فهرست نیست به منابع انسانی مراجعه کنید." },
  { title: "چطور فایل PDF را دانلود کنم؟", keywords: "files documents attachment pdf دانلود فایل اسناد سند پیوست اطلاعیه download دریافت فایل", href: inbox,
    titleEn: "How do I download a PDF?",
    bodyEn: "Open the Self-Service inbox and select Download beside the announcement or department document. Work report attachments are on the Reports tab. If an old entry contains only a filename, the file needs to be uploaded again. Each attachment can be up to 10 MB.",
    body: "در صندوق سلف‌سرویس، کنار پیوست اطلاعیه یا سند واحد روی «دانلود» بزنید. پیوست گزارش کار در تب گزارش‌هاست. فایل قدیمی که فقط نامش ذخیره شده باید دوباره بارگذاری شود. سقف حجم هر پیوست ۱۰ مگابایت است." },
  { title: "وظایف صندوق و اعلان‌ها", keywords: "notification alerts messages اعلان نوتیف اعلان نوتیفیکیشن notification inbox پیام انجام بستن", href: inbox,
    titleEn: "Inbox tasks and notifications",
    bodyEn: "Use the bell at the top to open a notification. Select a task in your Self-Service inbox and complete the action on the linked page. Reading a notification alone does not close the task.",
    body: "برای باز کردن موضوع اعلان، روی زنگ بالای صفحه و سپس روی اعلان بزنید. وظایف صندوق سلف‌سرویس به فرایند مربوط وصل‌اند. روی وظیفه بزنید و اقدام لازم را در همان بخش انجام دهید تا وضعیتش تغییر کند. خواندن پیام به‌تنهایی وظیفه را نمی‌بندد." },
  { title: "درخواست استعفا", keywords: "quit resignation leaving استعفا خروج تسویه resignation", href: profile,
    titleEn: "How do I resign?",
    bodyEn: "In Self-Service, select Resign and confirm your request. You cannot submit it twice. HR handles the offboarding process.",
    body: "در پروفایل سلف‌سرویس، گزینه استعفا را انتخاب کنید و درخواست را تأیید کنید. درخواست تکراری ثبت نمی‌شود. فرایند خروج را منابع انسانی پیگیری می‌کند." },
  { title: "جست‌وجو در سامانه", keywords: "find lookup جستوجو سرچ جستجو search نتایج", href: "/settings",
    titleEn: "Search in Soul",
    bodyEn: "Open the search bar at the top. Results are grouped according to your access. Choose Show more to see more matches.",
    body: "از جست‌وجوی نوار بالا استفاده کنید. نتیجه‌ها بر اساس دسترسی شما گروه‌بندی می‌شوند. برای دیدن بقیه نتیجه‌ها در همان گروه گزینه نمایش بیشتر را بزنید." },
  { title: "ایجاد درخواست جذب نیرو", keywords: "requisition vacancy open recruitment recruit جذب استخدام استخدام شروع چارت جایگاه سازمانی موقعیت خالی hiring recruitment", href: "/org", permission: "org.startHiring",
    titleEn: "How do I start hiring?",
    bodyEn: "In the organization chart, select a vacant position you can manage and start hiring. The request enters the approval chain in Talent Acquisition. The CEO and HR manager can also create a request manually.",
    body: "در نمودار سازمانی جایگاه خالی مجاز را انتخاب کنید و شروع جذب را بزنید. درخواست در بخش جذب نیرو وارد مسیر تأیید می‌شود. مدیرعامل و مدیر منابع انسانی می‌توانند درخواست دستی هم ایجاد کنند." },
  { title: "چرا جذب نیرو به مرحله سوم نمی‌رود؟", keywords: "publication third job posting unable stuck مرحله سوم مرحله 3 سه آگهی شرح شغل انتشار کانال jd استخدام stage publish", href: "/talent", permission: "ta.jd.edit",
    titleEn: "How do I publish a JD and reach stage 3?",
    bodyEn: "After request approval, complete and save all required job description fields in stage 2. Minimum salary must be positive and maximum salary at least as high. The HR manager must select a connected job board and publish the ad to open stage 3 for applications.",
    body: "بعد از تأیید درخواست، در مرحله دوم همه فیلدهای الزامی شرح شغل را کامل و ذخیره کنید. حداقل حقوق باید مثبت و حداکثر کمتر از حداقل نباشد. مدیر منابع انسانی باید دست‌کم یک کانال متصل را انتخاب و آگهی را منتشر کند. انتشار موفق، مرحله سوم دریافت رزومه را باز می‌کند." },
  { title: "انتقال متقاضیان به مصاحبه", keywords: "applicant interview resumes shortlist مصاحبه رزومه نامزد کارجو مرحله چهارم candidate interview", href: "/talent", permission: "ta.candidate.decide",
    titleEn: "Move candidates to interviews",
    bodyEn: "After publication, review applicants in stage 3, select candidates and move them to interviews. The HR manager or CEO schedules interviews.",
    body: "بعد از انتشار آگهی در مرحله سوم متقاضیان را بررسی و افراد مناسب را انتخاب کنید. سپس انتقال به مصاحبه را انجام دهید. زمان‌بندی مصاحبه با مدیر منابع انسانی یا مدیرعامل است." },
  { title: "تأیید یا رد درخواست جذب", keywords: "approval chain decisions تأیید زنجیره تایید مالی approval pending", href: "/talent", permission: "ws.talent",
    titleEn: "Approve or reject a hiring request",
    bodyEn: "Open the pending request in Talent Acquisition. Only the role assigned to the current approval step can decide. Final approval opens the job description stage. Finance managers can only decide approvals in their chain.",
    body: "در جذب نیرو درخواست منتظر تأیید را باز کنید. فقط نقش تعیین‌شده در نوبت فعلی زنجیره می‌تواند تصمیم بگیرد. پس از تأیید آخرین نوبت درخواست به مرحله شرح شغل می‌رود. دسترسی مدیر مالی به تصمیم‌گیری در زنجیره تأیید محدود است." },
  { title: "پرونده کارکنان و مدارک استخدام", keywords: "contract personnel employee پرونده کارمند پرسنل قرارداد آنبوردینگ hr employee", href: "/hr", permission: "ws.hr",
    titleEn: "Employee records and employment documents",
    bodyEn: "In HR Operations, open the employee record to see documents, work reports and employment details. Finalizing a hiring contract creates the employee record and a profile completion link.",
    body: "در عملیات منابع انسانی پرونده کارمند را باز کنید تا مدارک، گزارش‌های کار و اطلاعات استخدامی او را ببینید. پس از نهایی شدن قرارداد جذب، کارمند در انتظار تکمیل پروفایل و لینک ورود ایجاد می‌شود." },
  { title: "ثبت سند سازمانی", keywords: "policy policies assigning اسناد سازمانی تنظیمات راهنما اسناد واحد documents", href: "/settings?tab=documents", permission: "set.manage",
    titleEn: "Add an organization document",
    bodyEn: "In Settings, open Documents and add a document. Enter a title, supply text or a file and select the target departments. Employees in those departments can find it in their Self-Service inbox.",
    body: "در تنظیمات، تب اسناد را باز و سند جدید را انتخاب کنید. عنوان و متن یا فایل را وارد کنید و واحدهای مقصد را تعیین کنید. کارمندان واحد مقصد در صندوق سلف‌سرویس به سند دسترسی دارند." },
  { title: "اتصال کانال آگهی", keywords: "integration channels اتصال کانال تنظیمات کاریابی connectors", href: "/settings?tab=connectors", permission: "set.manage",
    titleEn: "Connect a job board",
    bodyEn: "Go to Settings and check the job board under Connectors. Only connected channels can be used to publish a job.",
    body: "در تنظیمات، تب اتصال‌ها وضعیت کانال کاریابی را بررسی کنید. فقط کانال متصل در انتشار آگهی قابل استفاده است." },
];

const ignore = new Set("را رو تو با یا در به که از برای چی چیه چطور چگونه کجا کجاست کنم کنم؟ کن می میشه میشه نمیشه بدهم میشود شود است هست چرا چه من یه یک این ان هم لطفا درباره و رو باید بدم بده میخوام وارد کنم کردن کدام اگر دارد کنم می‌کنم the how do i can is what where to my a an are you on or was why does could would should has have in me be your with of from for show please tell about at and it when who want get need this that if them without use hi hello thanks سلام درود ممنون سلامتی توضیح سوال دارم".split(" "));
function terms(text: string) {
  return text.toLowerCase().normalize("NFKC").replace(/[يى]/g,"ی").replace(/ك/g,"ک").replace(/[أإآ]/g,"ا")
    .replace(/[۰-۹]/g,d=>String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[ً-ٟ]/g,"")
    .replace(/‌ها(یی|ی)?/g,"").replace(/‌/g,"").replace(/جستجو/g,"جستوجو").replace(/شبای(?=$|[^\p{L}])/gu,"شبا")
    .split(/[^\p{L}\p{N}]+/u).filter(w => w && !ignore.has(w));
}

// BM25 with augmented title terms. Only authorized passages enter the corpus.
export function retrieve(question: string, corpus: Passage[]) {
  const keys = [...new Set(terms(question))];
  const docs = corpus.map(p => {
    const tokens = terms([p.title,p.title,p.titleEn,p.titleEn,p.keywords,p.body,p.bodyEn].join(" "));
    const tf = new Map<string, number>();
    for (const word of tokens) tf.set(word,(tf.get(word) ?? 0)+1);
    return { p, tf, length: tokens.length };
  });
  const mean = docs.reduce((sum,d)=>sum+d.length,0) / docs.length || 1;
  const weights = keys.map(k=>Math.log(1+(docs.length+.5)/(docs.filter(d=>d.tf.has(k)).length+.5)));
  const matches = docs.map(({p,tf,length})=>{
    const score = keys.reduce((sum,k,i)=>{
      const f = tf.get(k) ?? 0;
      return sum + weights[i]*f*2.2/(f+1.2*(.25+.75*length/mean));
    },0);
    return {p,score};
  }).filter(d=>d.score>0).sort((a,b)=>b.score-a.score);
  return matches.filter(d=>d.score>=matches[0].score*.45).slice(0,4).map(d=>d.p);
}
