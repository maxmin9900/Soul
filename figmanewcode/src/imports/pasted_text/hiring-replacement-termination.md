
Epic 04 — Position Operations (Hiring, Replacement, Termination)
هدف اپیک
اجرای عملیات منابع انسانی مستقیماً از روی خود Position در نمودار سازمانی، شامل:
شروع جذب برای Position خالی
جایگزینی برای Position پر
اخراج کارمند از Position
انتخاب و تخصیص کارمند موجود از بین کارکنان غیر فعال HR Operations به یک Position، در مواردی که نیاز به انتخاب نیروی موجود وجود دارد.
Business Rules
Rule-01: عملیات «شروع جذب» فقط روی Positionهایی با وضعیت Vacant قابل انجام است.
Rule-02: عملیات «جایگزینی» فقط روی Positionهایی با وضعیت Filled قابل انجام است.
Rule-03: با انجام هرکدام از عملیات جذب یا جایگزینی، یک Hiring Request ثبت می‌شود و به‌صورت خودکار به Talent Acquisition Workspace منتقل می‌شود؛ در آن Workspace یک Card جدید متناظر با همین Position ساخته می‌شود.
Rule-04: هر Hiring Request باید شامل «دلیل استخدام» باشد که همین‌جا (روی Position) تعیین می‌شود:
New Position
Replacement
این دلیل عیناً به Card ساخته‌شده در Talent Acquisition Workspace منتقل می‌شود.
Rule-05: در صورتی که وضعیت Position Hiring باشد و کاربر مجاز عملیات «لغو» را بزند، Session/Card متناظر در Talent Acquisition Workspace به وضعیت قفل‌شده / متوقف می‌رود، همراه با دلیل ثبت‌شده (مثلاً «لغو شده از مدیریت»)؛ خود Position نیز به Vacant بازمی‌گردد.
Rule-06: با اخراج کارمند از یک Position، وضعیت آن Position به Vacant تغییر می‌کند و کارمند از Position جدا می‌شود.
Rule-07: کارکنان در HR Operations Workspace دارای یکی از سه وضعیت زیر هستند:
Inactive: کارمند در حال حاضر روی هیچ Positionای قرار ندارد.
Active: کارمند در حال حاضر دارای Position است.
Pending: پروفایل کارمند ایجاد شده اما هنوز اطلاعات موردنیاز توسط خود کارمند تکمیل نشده است.
Rule-08: در صورتی که در فرآیند Position نیاز به انتخاب یک کارمند موجود باشد، سیستم باید امکان انتخاب Employee را از لیست کارکنان Inactive در HR Operations Workspace فراهم کند.
Rule-09: فقط Employeeهایی با وضعیت Inactive قابل انتخاب برای تخصیص به Position هستند. Employeeهای Active و Pending در این لیست قابل انتخاب نیستند.
Rule-10: Employee انتخاب‌شده باید از قبل در HR Operations Workspace دارای Profile باشد. در این فرآیند نباید Employee جدید ایجاد شود یا اطلاعات Employee مجدداً وارد شود.
Rule-11: اطلاعات Employee از HR Operations Workspace به Organization Workspace متصل می‌شود و پس از تخصیص موفق، Employee از وضعیت Inactive به Active تغییر می‌کند و Position به Filled تغییر وضعیت می‌دهد.
Rule-12: در لیست Employeeهای قابل انتخاب، امکان مشاهده Profile کارمند وجود دارد. دکمه View Profile که در UI فعلی طراحی شده است حفظ می‌شود و با کلیک روی آن Profile مربوط به Employee نمایش داده می‌شود.
Rule-13: قابلیت مشاهده Employee Profile در این Workspace فقط برای CEO و HR Manager مجاز است.
Rule-14: انتخاب Employee از لیست Inactive نباید باعث ایجاد Profile جدید شود؛ سیستم باید همان Employee موجود در HR Operations را به Position متصل کند.
User Flow
Flow 01 — Start Hiring
Position (Vacant)
   ↓
"شروع جذب"
   ↓
تعیین Hiring Reason = New Position
   ↓
ثبت Hiring Request
   ↓
Position = Hiring
   ↓
Card جدید در Talent Acquisition Workspace ساخته می‌شود
   ↓
تکمیل فرآیند استخدام
   ↓
Position = Filled
Flow 02 — Replacement
Position (Filled)
   ↓
"جایگزینی"
   ↓
تعیین Hiring Reason = Replacement
   ↓
ثبت Hiring Request
   ↓
Position همچنان = Filled
   ↓
Card جدید در Talent Acquisition Workspace ساخته می‌شود
   ↓
تکمیل فرآیند جایگزینی
   ↓
تخصیص Employee جدید به Position
   ↓
Position = Filled
Flow 03 — انتخاب Employee موجود
Position
   ↓
"Select Employee"
   ↓
نمایش لیست Employeeهای Inactive از HR Operations
   ↓
انتخاب Employee
   ↓
در صورت نیاز → View Profile
   ↓
تأیید تخصیص
   ↓
Employee = Active
   ↓
Employee به Position متصل می‌شود
   ↓
Position = Filled
نکته: Employeeهای دارای وضعیت Active یا Pending در این فرآیند قابل انتخاب نیستند.
Flow 04 — Cancel Hiring
Position (Hiring)
   ↓
"لغو"
   ↓
ثبت دلیل لغو
   ↓
Card متناظر در Talent Acquisition Workspace
= Locked / Stopped
   ↓
Position = Vacant
Flow 05 — Termination
Position (Filled)
   ↓
"اخراج"
   ↓
Employee از Position جدا می‌شود
   ↓
Employee = Inactive
   ↓
Position = Vacant
User Stories
US-01 — شروع فرآیند جذب برای Position خالی
به عنوان کاربر مجاز می‌خواهم روی یک Position با وضعیت خالی گزینه‌ی «افزودن درخواست جذب» را بزنم تا فرآیند استخدام برای آن جایگاه آغاز شود.
US-02 — درخواست جایگزینی برای Position پر
به عنوان کاربر مجاز می‌خواهم برای یک Position که در حال حاضر پر است درخواست جایگزینی ثبت کنم تا پیش از خروج نیروی فعلی، فرآیند جذب جایگزین آغاز شود.
US-03 — اخراج از Position
به عنوان کاربر مجاز می‌خواهم کارمند فعلی یک Position را از همان صفحه اخراج کنم تا وضعیت Position به‌روزرسانی و برای جذب مجدد آماده شود.
US-04 — همگام‌سازی وضعیت Position پس از عملیات
به عنوان سیستم می‌خواهم پس از هر عملیات (جذب/جایگزینی/اخراج) وضعیت Position را به‌روزرسانی کنم تا نمودار سازمانی همیشه وضعیت واقعی را نشان دهد.
US-05 — تعیین دلیل استخدام
به عنوان کاربر مجاز می‌خواهم هنگام ثبت درخواست جذب یا جایگزینی، دلیل آن را مشخص کنم (جدید / جایگزینی) تا در Talent Acquisition Workspace از همان ابتدا دلیل درخواست مشخص باشد.
US-06 — ایجاد خودکار Card در Talent Acquisition Workspace
به عنوان سیستم می‌خواهم پس از ثبت هر Hiring Request، یک Card متناظر در Talent Acquisition Workspace ایجاد کنم و اطلاعات Position و دلیل استخدام را به آن منتقل کنم تا فرآیند جذب بدون وارد کردن مجدد اطلاعات آغاز شود.
US-07 — لغو درخواست و قفل Session جذب
به عنوان کاربر مجاز می‌خواهم درخواست جذب یک Position را که در وضعیت «در حال جذب» است لغو کنم تا Card متناظر در Talent Acquisition Workspace به وضعیت «قفل‌شده / متوقف» برود و دلیل لغو (مثلاً لغو شده از مدیریت) روی آن ثبت شود.
US-08 — انتخاب Employee موجود برای Position
به عنوان کاربر مجاز می‌خواهم بتوانم از بین کارکنان Inactive موجود در HR Operations یک Employee را انتخاب کنم تا بدون ایجاد Profile جدید، آن Employee به Position موردنظر تخصیص داده شود.
US-09 — مشاهده Employee Profile
به عنوان CEO یا HR Manager می‌خواهم بتوانم از لیست Employeeهای قابل انتخاب، Profile یک Employee را مشاهده کنم تا پیش از تخصیص، اطلاعات فرد را بررسی کنم.
US-10 — تغییر وضعیت Employee پس از تخصیص
به عنوان سیستم می‌خواهم پس از تخصیص موفق یک Employee به Position، وضعیت Employee از Inactive به Active تغییر کند و Position نیز به Filled تغییر وضعیت دهد تا وضعیت سازمان و کارکنان با یکدیگر همگام باشند.
US-11 — جلوگیری از انتخاب Employee نامعتبر
به عنوان سیستم می‌خواهم فقط Employeeهای دارای وضعیت Inactive را برای انتخاب و تخصیص به Position نمایش دهم تا Employeeهای Active یا Pending به اشتباه به Position دیگری تخصیص داده نشوند.
Roles & Permissions
سه نقش زیر تنها نقش‌هایی هستند که در این Workspace عملاً کار می‌کنند:
نقش	دامنه‌ی دید نمودار	قابلیت‌ها در این Workspace
مدیرعامل	کل سازمان (همه‌ی دپارتمان‌ها)	CRUD کامل روی Department/Team/Position در کل سازمان، شروع جذب/جایگزینی/لغو/اخراج در کل سازمان، انتخاب Employeeهای Inactive، مشاهده Employee Profile
مدیر منابع انسانی	کل سازمان (همه‌ی دپارتمان‌ها)	CRUD کامل روی Department/Team/Position در کل سازمان، شروع جذب/جایگزینی/لغو/اخراج در کل سازمان، انتخاب Employeeهای Inactive، مشاهده Employee Profile
مدیر دپارتمان	فقط دپارتمان خودش	مشاهده و مدیریت محدود به دپارتمان خود: CRUD روی Team/Position داخل دپارتمانش، شروع جذب/جایگزینی/لغو/اخراج فقط برای Positionهای دپارتمان خودش

نکته: قابلیت View Employee Profile فقط برای مدیرعامل و مدیر منابع انسانی فعال است.
نکته: «Lead» تیم صرفاً یک فیلد اطلاعاتی روی Entity تیم است (مشخص می‌کند چه کسی مسئول تیم است)، نه یک نقش مجزا با دسترسی سیستمی.
