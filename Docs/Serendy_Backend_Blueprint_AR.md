# SERENDY — Backend Blueprint (Supabase / Postgres)

## وثيقة مرجعية لبناء الباكند وربطه بتطبيق Mobile في نسخة MVP

**الإصدار:** 1.0
**تاريخ الإعداد:** 17 ديسمبر 2026
**الوثيقة المرافقة:** `Serendy_MVP_Product_Blueprint_AR_v1.3.md` (يُشار إليها هنا بـ **MB** = Mobile Blueprint)
**الغرض:** تحديد معمارية الباكند وعقد الربط مع التطبيق ونموذج البيانات والأمان وخطة التنفيذ، مستندةً إلى أفضل الممارسات المنشورة رسمياً لـSupabase وPostgres.

> **تنبيه حول الدقة:** أصل المتطلبات هو إعلان Backend المنشور على Wellfound (انظر MB القسم 2.2)، وهو ليس مواصفات داخلية. كل ما يخص **كيفية البناء** مأخوذ من توثيق Supabase الرسمي ومصادر هندسية مذكورة في القسم 13، بتاريخ 17 ديسمبر 2026. توثيق Supabase يتغير بسرعة (مفاتيح API وحدود Edge Functions مثالان)، فتحقق من الصفحة الرسمية قبل اعتماد أي رقم أو سلوك.

---

## فهرس الوثيقة

1. الملخص التنفيذي والقرارات المعمارية
2. مراجعة المبادئ المشتركة (من MB إلى الباكند)
3. خلاصة البحث: أفضل الممارسات ولماذا تهمّ Serendy
4. المعمارية المقترحة
5. نموذج البيانات والأمان (Schema وRLS)
6. عقد الربط بين Mobile وBackend (API Contract)
7. وحدات الباكند بالتفصيل
8. المراقبة والتشغيل والنسخ الاحتياطي
9. البيئات والترحيلات (Migrations) وCI
10. مراجعة الأمان قبل Beta (يناير–فبراير 2027)
11. خطة التنفيذ مرتبطة بمراحل MB
12. مصفوفة التتبع: إعلان Backend ← هذه الوثيقة ← MB
13. المصادر وحالة التحقق وما لم يُتحقق منه
14. أسئلة مفتوحة للمؤسس

---

## 1. الملخص التنفيذي والقرارات المعمارية

### 1.1 الفكرة بجملة واحدة

**Supabase (Postgres + Auth + Storage + Edge Functions) هو الباكند كله. التطبيق يتحدث إليه عبر مفتاح عام (Publishable) وجلسة المستخدم، وكل قاعدة عمل (التوفر، السوق، الترتيب، الصلاحيات) تعيش في قاعدة البيانات أو في Edge Functions، لا في التطبيق.**

### 1.2 القرارات المعمارية (ADR مختصرة)

| # | القرار | البديل المرفوض | السبب | مصدر |
|---|---|---|---|---|
| A1 | RLS مفعّلة على كل جدول معرَّض + سحب الصلاحيات الافتراضية ثم منح الضروري فقط | الاعتماد على السياسات وحدها | السياسات لا تسحب الـGrants الافتراضية؛ جدول بلا RLS مقروء ومكتوب لأي دور | S1 |
| A2 | التطبيق يحمل **Publishable key** فقط، والـSecret key لا يغادر Edge Functions/العمّال | تضمين `service_role` | `service_role` يتجاوز RLS كلياً | S4 |
| A3 | جلسة **مجهولة** (Anonymous Sign-in) افتراضياً مع ترقية لاحقة إلى حساب | حساب إجباري قبل التصفح | يقلل الاحتكاك ويحافظ على RLS لأن المجهول يستخدم دور `authenticated` | S6 |
| A4 | الترتيب والفلترة والتنويع في **دوال RPC/Views** داخل Postgres | حسابها في التطبيق | منطق واحد قابل للاختبار، بيانات أقل على الجهاز (مبدأ من MB 6.3) | MB |
| A5 | استيراد الكتالوجات عبر **طوابير (pgmq) + Cron + عمّال صغار** | استيراد كل شريك في طلب واحد | Edge Function محدودة CPU بـ2 ثانية وانتظار 150 ثانية | S8, S10 |
| A6 | المساعد الذكي يُرجع **فلاتر JSON منظمة فقط**، والنتائج تُقرأ من القاعدة بجلسة المستخدم | ترك النموذج يكتب الإجابة والأسعار | منع اختراع السعر/التوفر (مبدأ MB 5.6) وإبقاء RLS سارية | MB |
| A7 | بحث الصور بـ**pgvector + فهرس HNSW** داخل Postgres | قاعدة متجهات منفصلة | البيانات في مكان واحد وجاهز للـJOIN مع الفلاتر | S12 |
| A8 | اشتراكات الويب عبر Stripe Webhooks موقَّعة ومعالجة بـ**Idempotency** | الثقة بحالة يرسلها التطبيق | التطبيق لا يُؤتمن على حالة الدفع | S17 |
| A9 | مشاريع Supabase **منفصلة** للتطوير والـStaging والإنتاج، والتغييرات عبر Migrations فقط | تعديل الإنتاج من اللوحة | قابلية التكرار والمراجعة | S16 |

### 1.3 ما لا يغطيه هذا المرجع

لا يحدد اختيار مزوّد LLM أو مزوّد التحويل الصوتي أو نموذج Embeddings أو شبكات الـAffiliate. هذه قرارات تجارية وتقنية تُحسم مع المؤسس (القسم 14). الوثيقة تضع **القيود والضوابط** التي يجب أن يلتزم بها أي اختيار.

---

## 2. مراجعة المبادئ المشتركة (من MB إلى الباكند)

راجعتُ المبادئ التي بُنيت عليها MB واستخرجتُ ما يُلزم الباكند منها. كل مبدأ مقابل بقاعدة تنفيذية قابلة للفحص:

| # | المبدأ في MB | القاعدة المقابلة في الباكند | أين تُطبَّق |
|---|---|---|---|
| P1 | **التصنيف بثلاث درجات يقين** (مذكور / استنتاج / اقتراح) | كل بند هنا يُوسَم بمصدره: `[Sx]` من البحث، `[MB]` من الوثيقة الأولى، `[عام]` معرفة هندسية عامة لم تُتحقق في هذه الجلسة، `[اقتراح]` | كل الأقسام |
| P2 | **Discovery first, purchase at the partner** | لا سلة ولا Checkout ولا مخزون مملوك في الباكند. الجداول تخدم الاكتشاف والإحالة فقط | القسم 5 |
| P3 | **لا تخترع بيانات** (السعر/التوفر/المواصفات) | المساعد لا يرى إلا حقولاً مرجعة من الاستعلام، والتوفر يُحسب من `availability_status` + `last_checked_at` لا من النموذج | 7.5 |
| P4 | **unavailable ≠ unknown** وعدم عرض المعلومة القديمة كأنها Live | `enum` من ثلاث حالات + مدة صلاحية لكل شريك؛ المنتج غير المتحقق منه لا يدخل الموجز | 5.2 و7.2 |
| P5 | **السعر قيمة + عملة منفصلتان**، والعرض مرتبط بسوق | `numeric` + `currency_code` + `country_code` في `product_offers` | 5.2 |
| P6 | **منطق العمل في القاعدة** لا في التطبيق | RPC/Views لـFeed وSearch؛ التطبيق يعرض فقط | 6 و7.3 |
| P7 | **لا تدّع التعلم الآلي إن كان قواعد ثابتة** | الترتيب v0 قواعد شفافة موثقة؛ لا تسمية "AI ranking" قبل وجود نموذج | 7.3 |
| P8 | **لا أرقام مستهدفة عشوائية قبل Baseline** | القسم 8 يحدد **مقاييس** لا أهدافاً؛ والقيم الزمنية في الأمثلة علامات مؤقتة تُضبط بعد القياس | 8 |
| P9 | **ابدأ صغيراً ثم وسّع** (لا مئات المتاجر قبل إثبات العودة اليومية) | طبقة ingestion عامة بمحوّل (Adapter) لكل شريك، وMVP بمصدر أو مصدرين فقط | 7.2 |
| P10 | **الخصوصية بالتصميم** (القاصرون، الإفصاح، حذف الحساب) | حذف الحساب كدالة خلفية، سياسة احتفاظ للأحداث، لا معرّفات مستخدم في روابط الشركاء | 7.1 و7.9 |

**ثغرات مبادئ وجدتُها في MB أثناء المراجعة (أُصلحت في MB 1.3):**

1. MB 5.14 تقترح الجلسة المجهولة دون ذكر أنها تستخدم دور `authenticated` وتمر من سياسات "المسجَّلين فقط"، ولا الحاجة إلى CAPTCHA وتنظيف دوري. أُضيف في MB 1.3 [S6, S7].
2. MB تقول "لا تضع أسراراً في التطبيق" دون التمييز بين Publishable وSecret. أُضيف في MB قسم 11 [S4].
3. MB 5.14 تؤجل سن الموافقة الرقمية إلى "تحقق قانوني". تم التحقق من فرنسا وبلجيكا (القسم 3.12) وبقيت سويسرا غير محققة.

---

## 3. خلاصة البحث: أفضل الممارسات ولماذا تهمّ Serendy

> الصيغ أدناه إعادة صياغة بكلماتنا. الروابط الكاملة في القسم 13.

### 3.1 RLS والصلاحيات (Grants)

- الجدول في Schema معرَّض للـAPI **بلا RLS** يقرؤه ويكتبه أي دور لديه Grant عليه. وعلى المشاريع التي ما زالت تمنح `anon` و`authenticated` صلاحيات افتراضية، يجب سحبها صراحةً؛ إضافة السياسات لا تسحبها [S1].
- ترتيب العمل لكل جدول: فعّل RLS ← اسحب الصلاحيات ← امنح الضروري فقط ← اكتب سياسة لكل عملية ← اكتب اختبارات pgTAP تؤكد السماح والمنع لدورَي `anon` و`authenticated` ← شغّل `supabase test db` [S1].
- في تعديل (UPDATE) تحدد `using` أي الصفوف تُعدَّل، وتحدد `with check` شكل الصف الناتج، وبها يُمنع المستخدم من إعادة إسناد `user_id` لشخص آخر [S1].
- الـViews تتجاوز RLS افتراضياً لأنها تُنشأ بصلاحيات مالكها؛ في Postgres 15+ استخدم `security_invoker = true` [S1, S20]. والـMaterialized Views لا تدعم RLS أصلاً فلا تُعرَّض [S20].
- الـGrants والـRLS تُكتب في **نفس الـMigration** [S1].

**المعنى لـSerendy:** كل جدول في القسم 5 يأتي مع Grants وسياسات واختبار. وأي View على جداول المستخدم (مثل المحفوظات) يكون `security_invoker`.

### 3.2 تعريض الـAPI (Data API)

- كل جدول أو View أو دالة في Schema معرَّض يمكن الوصول إليه بالمفتاح العام. الدوال الجديدة قابلة للاستدعاء من كل الأدوار افتراضياً [S3].
- يمكن تعطيل إعداد "Automatically expose new tables" كي لا يصبح الجدول الجديد قابلاً للوصول دون قرار صريح [S3].
- دوال `SECURITY DEFINER` تتجاوز RLS لأنها تعمل بصلاحيات منشئها، فلا تُستخدم لحل خطأ صلاحيات، وتوضع في Schema **غير معرَّض**، وتحوي فحص `auth.uid()` وتحدد `search_path` [S20].
- قد يُستخدم Schema مخصص مثل `api` لتحديد سطح الـAPI بوضوح، بشرط أن يُعامل كل جدول فيه كما يُعامل `public` [S3].

**المعنى:** نقترح إبقاء `public` للجداول والـViews والـRPC المعرَّضة عمداً، و`private` (غير معرَّض) لدوال الأمان والـStaging وجداول العمل الداخلية.

### 3.3 مفاتيح الـAPI

- **Publishable key** (`sb_publishable_...`) آمن للتطبيق والمتصفح ويستند إلى RLS. **Secret key** (`sb_secret_...`) للخوادم وEdge Functions والعمّال ويتجاوز RLS (`BYPASSRLS`) [S4].
- المفاتيح القديمة `anon` و`service_role` قيد الإيقاف. المصادر الرسمية تذكر "نهاية 2026" في صفحة وصيغة "أوائل 2027" في أخرى، فالتاريخ الدقيق غير مؤكد وجب التحقق قبل Beta [S4, S5].
- استدعاءات `pg_net` (ومنها Database Webhooks) التي كانت ترسل `service_role` في ترويسة `Authorization` يجب أن ترسل المفتاح الجديد في ترويسة `apikey` لأنه ليس JWT [S5].
- داخل Edge Functions تتوفر متغيرات `SUPABASE_PUBLISHABLE_KEYS` و`SUPABASE_SECRET_KEYS` كقواميس JSON [S5, S9].

**المعنى:** نبني على المفاتيح الجديدة من اليوم الأول، لأن Beta في مارس 2027 وهو موعد قريب من نافذة الإيقاف.

### 3.4 الهوية: الجلسات المجهولة

- المستخدم المجهول **ليس** دور `anon`؛ هو مستخدم حقيقي في `auth.users` يستخدم دور `authenticated`، ويمكن تمييزه من المسجَّل عبر الـClaim `is_anonymous` في JWT [S6].
- لذلك أي سياسة مكتوبة لـ"المسجَّلين" **يمر منها المجهولون**. ينصح التوثيق بسياسة **Restrictive** تفحص `is_anonymous` حتى لا تتجاوزها سياسة Permissive أخرى (لأن السياسات الـPermissive تُدمج بـOR) [S7].
- مخاطر إساءة الاستخدام: المجهولون يُخزَّنون في القاعدة فيمكن تضخيمها بطلبات متكررة. يُوصى بتفعيل CAPTCHA (أو Turnstile)، والحد الافتراضي 30 طلباً في الساعة لكل IP قابل للتعديل [S6]. ولا يحذف Supabase المجهولين القدامى تلقائياً، فتحتاج مهمة تنظيف دورية [S6].
- بعد ربط الجلسة بهوية دائمة، يلزم تحديث الجلسة (Refresh) وإلا فشلت الطلبات بالخطأ `42501` حتى تتجدد الـClaims [S7].

**المعنى:** MB 5.14 تقترح هذا النمط؛ هنا نضيف الضوابط الأربعة: CAPTCHA، سياسات Restrictive، تنظيف دوري، وتحديث الجلسة بعد الترقية.

### 3.5 أداء RLS

- غلّف الدوال بـ`select`: `(select auth.uid()) = user_id` بدل `auth.uid() = user_id` كي تُقيَّم مرة للاستعلام لا لكل صف [S2].
- أضف فهرساً على الأعمدة المستخدمة في السياسات (غير المفاتيح الأساسية) [S2].
- أضف فلتراً صريحاً (`.eq('user_id', ...)`) من العميل حتى لا يعتمد الاستعلام على RLS للتصفية [S2].
- في سياسات الانضمام اجعل المقارنة بمجموعة ثابتة (`team_id in (select ... where user_id = auth.uid())`) لا بالانضمام للجدول المصدر [S2].
- قبل إعادة كتابة سياسة، قس الاستعلام مع RLS ومن دونها (في بيئة غير إنتاجية) لتعرف إن كانت السياسة هي السبب [S2].

### 3.6 حدود Edge Functions وما تعنيه للمعمارية

حسب صفحة الحدود الرسمية [S8]: ذاكرة 256MB؛ **وقت CPU أقصاه 2 ثانية** لكل طلب (لا يشمل انتظار الشبكة)؛ مهلة انتظار الاستجابة 150 ثانية (وإلا 504)؛ مدة العامل (Wall clock) 150 ثانية في الخطة المجانية و400 في المدفوعة؛ حتى 100 سر لكل مشروع بحد 48KiB للسر الواحد؛ لا اتصالات صادرة إلى المنفذين 25 و587.

**المعنى:**

- لا يصلح تحليل ملفات Feed ضخمة (CPU) داخل Edge Function واحدة. نقسّم العمل إلى دفعات صغيرة عبر الطوابير (القسم 7.2).
- استدعاء LLM أو خدمة الصوت مناسب (انتظار شبكة لا CPU)، لكن يجب ضبط مهلة وحد أقصى للإعادة.
- البريد لا يُرسل عبر SMTP مباشر من Edge Function (المنفذان محجوبان)؛ نستخدم API لمزوّد بريد.

### 3.7 الطوابير والجدولة

- Supabase Queues مبنية على `pgmq`: رسائل مخزنة في قاعدتك مع **ضمان التسليم**، وتتحكم في وصول المستهلكين بصلاحيات وRLS، وتُدار من اللوحة [S10].
- النمط الشائع: `pg_cron` يجدول ← `pg_net` يستدعي Edge Function ← الدالة تقرأ دفعة من الطابور وتعالجها. الأعمال المجدولة يُفضَّل أن "تضيف رسائل" للطابور بدل أن تؤدي العمل بنفسها [S10، مقالان مجتمعيان: S21].
- تعريف الطوابير والجدولة يوضع في Migration كي تتطابق البيئات [S21].
- Supabase نفسها تقدم نمط "Automatic Embeddings": Trigger يضيف مهمة للطابور، وCron يجمّعها، وEdge Function تولّد المتجه وتحدّث العمود [S11].

### 3.8 pgvector وبحث الصور

- **HNSW** هو الفهرس الافتراضي الموصى به، ويمكن بناؤه فور إنشاء الجدول (بخلاف IVFFlat الذي يحتاج بيانات كافية) [S12].
- من pgvector 0.8.0 يوجد **iterative index scan** للاستعلامات المفلترة (`hnsw.iterative_scan`) وهو **معطّل افتراضياً**، وبدونه قد ترجع نتائج أقل من المطلوب عند وجود `where` انتقائي [S12]. مهم لنا لأن كل بحث بصري سيُفلتر بالسوق والتوفر.
- حد الأبعاد للفهرس HNSW 2000 (وما فوقه عبر `halfvec`) [S12، S22]. نموذج CLIP يعطي 512 أو 768 بُعداً حسب النسخة [S13، S23].
- الفهرسة تقريبية؛ النتائج قد تتغير قليلاً بعد إضافة الفهرس [S12].

### 3.9 صور المنتجات والتخزين

- Supabase Storage يقدم CDN عالمياً وتحويل صور فورياً (تصغير/اقتطاع/ضغط) مع تحويل تلقائي لـWebP للعملاء الداعمين؛ **متاح للخطة Pro فما فوق** [S14].
- حد الصورة 50MB ودقة 110MP للتحويل [S14].
- مقال إطلاق الـSmart CDN يذكر أن تحديث الصورة أو حذفها يُنظّف الكاش خلال نحو 60 ثانية عالمياً، وأن التسعير يُحسب بعدد الصور الأصلية المحوَّلة لا بعدد التحويلات [S24].

**المعنى:** يتوقف القرار على **هل تسمح شروط شبكات الـAffiliate بنسخ صور المنتجات إلى Storage**. إن لم تسمح، تبقى الصور على روابط الشريك ولا ينطبق التحويل (سؤال مفتوح رقم 3).

### 3.10 اشتراكات Stripe

- مثال Supabase الرسمي يتحقق من **توقيع** الـWebhook عبر `constructEventAsync` وسرّ التوقيع المخزَّن كسر في Edge Functions؛ الفشل يعيد 400 [S17].
- الدالة المستقبِلة لـWebhook الخارجي يجب أن تُنشر بدون التحقق من JWT (`verify_jwt = false` أو `--no-verify-jwt`)، لأن Stripe يرسل توقيعاً لا JWT؛ وهذا يجعل الرابط عاماً، فالتوقيع هو خط الدفاع الوحيد [S17، وملاحظة مجتمعية S25].
- يجب قراءة الجسم كنص خام قبل التحقق من التوقيع، وتسجيل معرّف الحدث لمنع المعالجة المكررة (Idempotency) [S26، مصدر مجتمعي].

### 3.11 استيراد كتالوجات الشركاء

مبادئ مستخلصة من مقال هندسي عن استيراد ملفات الموردين إلى Postgres [S18] (مصدر ثانوي، نتحقق منها بالتجربة):

- رفع الملف مباشرة إلى تخزين الكائنات ثم **تحليل في الخلفية** (لا في طلب HTTP واحد).
- **تحقق على مستوى الصف** مع تقرير أخطاء، فلا يُرفض الملف كله بسبب صف واحد.
- **Upsert جماعي يتخطى الصفوف غير المتغيرة** (شرط `WHERE` على `ON CONFLICT DO UPDATE`) فيدل `updated_at` على المتغير فقط وتعمل المهام اللاحقة (كالفهرسة) على المتغير وحده.
- المنتج الغائب عن الملف يُعلَّم **للإخفاء لا للحذف**، وبعد نجاح التحقق من ملف كامل وعدد صفوف معقول فقط، مع تسجيل آخر استيراد رآه.
- معالجة **التسليم المكرر** للمهمة بتفقد حالة الاستيراد أولاً.

### 3.12 القاصرون (GDPR المادة 8)

- GDPR تضع 16 سنة افتراضياً وتتيح للدول خفضها حتى 13؛ **لا يوجد سن موحد** عبر الاتحاد، وعلى الخدمة متعددة الأسواق مراجعة كل سوق [S19].
- **فرنسا:** 15 سنة؛ دون ذلك تلزم موافقة القاصر وصاحب السلطة الأبوية معاً [S19-أ].
- **بلجيكا:** 13 سنة (المادة 7 من القانون الصادر في 30 يوليو 2018) [S19-ب].
- **سويسرا:** غير مغطاة في هذا البحث. ليست عضواً في الاتحاد ولها قانونها الخاص (nFADP) فلا تُفترض مساواتها بالنموذج الأوروبي.
- هذه الأرقام تنطبق حين تكون **الموافقة** هي الأساس القانوني للمعالجة؛ الأساس القانوني للتحليلات والإشعارات يحتاج تحديداً مع مختص.

> **هذه ليست استشارة قانونية.** تُستخدم لتصميم نقطة قرار (حاجز عمر) لا لاعتماد صياغة قانونية.

### 3.13 الإنتاج والتشغيل

- مراجعة **Security Advisor** و**Performance Advisor** من اللوحة، وتفعيل RLS على كل الجداول، وحماية حساب Supabase بـMFA، وتعدد المالكين في المنظمة [S15].
- `pg_stat_statements` لتحديد الاستعلامات البطيئة، واختبار تحميل (يفضَّل في Staging) [S15].
- **PITR** مُوصى به إن توقعتَ قاعدة أكبر من 4GB؛ أقراص المشروع بمتانة 99.8–99.9% افتراضياً، وPITR للمتانة، وReplicas للتوفر [S15].
- الخطة المجانية قد تُوقَف عند الخمول المنخفض لمدة 7 أيام؛ الخطة Pro تمنح الدعم، وPro تفتح Branching [S15, S16].
- تحديد `statement_timeout` لدور `authenticated` لمنع الاستعلامات الجامحة [S27، مصدر مجتمعي].

---

## 4. المعمارية المقترحة

### 4.1 المكوّنات

```text
                    ┌──────────────────────────────────────┐
                    │        Mobile (React Native/Expo)    │
                    │  Publishable key + JWT المستخدم       │
                    └───────┬───────────────┬──────────────┘
                            │               │
              PostgREST (RPC / جداول)       Edge Functions
              RLS تُطبَّق بهوية المستخدم     (assistant، stripe-checkout،
                            │               delete-account، stt-proxy)
                            ▼               │
        ┌───────────────────────────────────▼──────────────┐
        │                Postgres (EU region)              │
        │  public:   جداول + Views(security_invoker) + RPC │
        │  private:  دوال definer، staging، stripe_events،  │
        │            merchant_feed_runs، product_embeddings│
        │  امتدادات: pgmq، pg_cron، pg_net، pgvector، pg_trgm│
        └──────┬───────────────────────────┬───────────────┘
               │ Cron → Queue → عمّال       │
               ▼                           ▼
   ┌────────────────────────┐     ┌──────────────────────┐
   │ عمّال Ingestion         │     │ Supabase Storage      │
   │ (Edge Functions صغيرة   │     │ ملفات Feed الخام،     │
   │  أو عامل خارجي للثقيل)   │     │ صور (إن سُمح)         │
   └──────────┬─────────────┘     └──────────────────────┘
              │ Secret key (خادم فقط)
              ▼
   شبكات Affiliate / APIs الشركاء        مزوّد LLM / STT / Embeddings (خارجي)

   Stripe ──(Webhook موقَّع)──► Edge Function ──► subscriptions
```

### 4.2 مسؤولية كل مكوّن

| المكوّن | يفعل | لا يفعل |
|---|---|---|
| **PostgREST + RPC** | قراءة الموجز والبحث والمحفوظات بهوية المستخدم | لا يستخدم Secret key |
| **Edge Functions (طلب-استجابة)** | المساعد، إنشاء جلسة Stripe، حذف الحساب، وسيط الصوت إن لزم | لا تحلل ملفات كبيرة (حد CPU) [S8] |
| **pg_cron + pgmq** | جدولة المزامنة وتوزيع العمل على دفعات | لا ينفذ العمل الثقيل داخل SQL |
| **عمّال Ingestion** | جلب ملف شريك، تحقق، Upsert، إضافة مهام Embeddings | لا يعرضون واجهة |
| **Storage** | ملفات Feed الخام، وصور المنتجات إن سمحت الشروط | لا يخزن تسجيلات صوتية للمستخدمين |
| **Stripe Webhook function** | يتحقق من التوقيع ويحدّث `subscriptions` | لا يثق بحالة من التطبيق |

### 4.3 تدفقات رئيسية

**أ. فتح التطبيق لأول مرة:** `signInAnonymously` (مع CAPTCHA) ← إنشاء `profiles` عبر Trigger ← استدعاء `get_feed_v1` ← عرض بطاقات.

**ب. الحفظ:** `insert` في `saved_products` (RLS: صاحب السجل) ← تحديث `user_seen_products` ← حدث `product_saved`.

**ج. الانتقال إلى متجر الشريك:** التطبيق يفتح `affiliate_url` من العرض ← يسجل حدث `merchant_outbound_clicked` بمعرّف نقرة عشوائي `click_id` لا معرّف المستخدم.

**د. تحديث الكتالوج:** Cron يضيف مهمة لكل شريك مستحق ← عامل يجلب الملف ← يحلل على دفعات ← Upsert ← تعليم الغائب للإخفاء ← مهام Embeddings (P3).

**هـ. المساعد:** التطبيق ← Edge Function `assistant-query` ← LLM يُرجع JSON فلاتر ← تحقق Schema ← استدعاء `search_products_v1` **بجلسة المستخدم** ← إرجاع نتائج القاعدة وشرحاً قصيراً مبنياً على حقولها.

---

## 5. نموذج البيانات والأمان (Schema وRLS)

> **هذا القسم هو المرجع التفصيلي للـSchema، وعند التعارض مع MB القسم 7 يغلب هذا القسم.** الشيفرة أدناه **مسوّدة** تُختبر محلياً بـ`supabase db reset` و`supabase test db` قبل أي اعتماد.

### 5.1 اتفاقيات

- **Schemas:** `public` (معرَّض عمداً) و`private` (غير معرَّض؛ دوال Definer، Staging، جداول عمل). تحقق من قائمة Exposed schemas في إعدادات Data API ألا تحوي غير ما تقصد [S3].
- كل جدول في `public`: `enable row level security` + `revoke all` من `anon, authenticated` + `grant` الضروري + سياسة لكل عملية + اختبار pgTAP، في **نفس الـMigration** [S1].
- الأدوار: لا تمنح `anon` شيئاً؛ التطبيق يسجّل دخولاً مجهولاً أولاً، فيصل كل المستخدمين بدور `authenticated`. وبهذا لا يقرأ الزواحف الكتالوج دون جلسة.
- المعرّفات `uuid`؛ الأوقات `timestamptz`؛ السعر `numeric(12,2)` منفصل عن العملة (مبدأ P5).
- **نمط الغلاف (Wrapper):** حين تلزم دالة Definer (مثل البحث في Embeddings المخزنة في `private`)، تُكتب في `private` ويُنشأ لها غلاف `security invoker` في `public` يستدعيها. يتطلب منح `usage on schema private` و`execute` للدور المعني دون تعريض Schema في الـAPI. **[اقتراح — يُختبر محلياً قبل الاعتماد]**
- كل دالة Definer: `set search_path = ''` + فحص `auth.uid()` + سحب `execute` من `public` و`anon` [S20].
- الـViews على بيانات مستخدم: `with (security_invoker = true)`. لا Materialized Views في Schema معرَّض [S20].

### 5.2 الكتالوج

```sql
create extension if not exists pg_trgm;
create extension if not exists unaccent;
create schema if not exists private;

create type public.availability_status as enum ('available', 'unavailable', 'unknown');

create table public.merchants (
  id                    uuid primary key default gen_random_uuid(),
  name                  text not null,
  domain                text,
  logo_url              text,
  supported_countries   char(2)[] not null default '{}',
  supported_currencies  char(3)[] not null default '{}',
  feed_source           text,                       -- api | affiliate_feed | file
  feed_status           text not null default 'inactive'
                          check (feed_status in ('inactive','active','paused','failing')),
  freshness_ttl         interval not null default interval '24 hours',  -- قيمة مؤقتة تُضبط بعد القياس (P8)
  is_enabled            boolean not null default false,
  created_at            timestamptz not null default now()
);

create table public.products (
  id                   uuid primary key default gen_random_uuid(),
  merchant_id          uuid not null references public.merchants(id),
  external_product_id  text not null,               -- معرّف الشريك، لا تستخدم العنوان كمعرّف
  title                text not null,
  description          text,
  brand                text,
  category             text,
  canonical_url        text,
  is_active            boolean not null default true,   -- الإخفاء لا الحذف
  content_hash         text not null,                   -- لاكتشاف التغيير عند الاستيراد
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  unique (merchant_id, external_product_id)
);

-- العرض: السعر والتوفر مرتبطان بسوق وعملة
create table public.product_offers (
  id                   uuid primary key default gen_random_uuid(),
  product_id           uuid not null references public.products(id) on delete cascade,
  country_code         char(2) not null,
  currency_code        char(3) not null,
  price_amount         numeric(12,2) not null check (price_amount >= 0),
  affiliate_url        text not null,
  availability_status  public.availability_status not null default 'unknown',
  last_checked_at      timestamptz,
  source_updated_at    timestamptz,
  unique (product_id, country_code)
);

create table public.product_images (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products(id) on delete cascade,
  image_url   text not null,
  sort_order  int  not null default 0,
  width       int,
  height      int
);

-- المقاسات/الألوان: على مستوى العرض (السوق) لأن المخزون يختلف بين الأسواق
create table public.product_variants (
  id                   uuid primary key default gen_random_uuid(),
  offer_id             uuid not null references public.product_offers(id) on delete cascade,
  variant_label        text,
  size                 text,
  color                text,
  availability_status  public.availability_status not null default 'unknown'
);
```

**مصدر الحقيقة للتوفر (يحل التكرار الذي رصدته MB 1.2):** `product_variants` ترتبط بـ`product_offers` لا بـ`products`. توفر العرض = توفر أي Variant عند وجودها، وإلا يُخزَّن مباشرة في العرض. يحسبه الاستيراد داخل نفس المعاملة.

**الفهارس (حدٌّ أدنى، وتُراجع بـPerformance Advisor [S15]):**

```sql
create index on public.products (merchant_id) where is_active;
create index on public.product_offers (country_code, availability_status, last_checked_at desc);
create index on public.product_images (product_id, sort_order);
create index on public.product_variants (offer_id);
```

**الصلاحيات:**

```sql
-- لكل جدول كتالوج: القراءة للمسجَّلين (بمن فيهم المجهولون)، والكتابة للخدمة فقط
alter table public.products enable row level security;
revoke all on table public.products from anon, authenticated;
grant select on table public.products to authenticated;
grant select, insert, update, delete on table public.products to service_role;
create policy products_read on public.products
  for select to authenticated using (is_active);
-- كرّر النمط لـmerchants (is_enabled) وproduct_offers وproduct_images وproduct_variants
```

### 5.3 المستخدم

```sql
create table public.profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  created_at   timestamptz not null default now(),
  locale       text,
  country_code char(2),
  age_bracket  text,        -- يُحسم في 5.14 من MB؛ قد يُحذف إن لم يُطلب العمر
  updated_at   timestamptz not null default now()
);

create table public.user_preferences (
  user_id               uuid primary key references auth.users(id) on delete cascade,
  preferred_categories  text[] not null default '{}',
  preferred_brands      text[] not null default '{}',
  min_price             numeric(12,2),
  max_price             numeric(12,2),
  currency_code         char(3),
  updated_at            timestamptz not null default now()
);

create table public.saved_products (
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id  uuid not null references public.products(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, product_id)
);

create table public.user_seen_products (       -- يلبّي معيار "عدم التكرار" في MB 5.1
  user_id       uuid not null references auth.users(id) on delete cascade,
  product_id    uuid not null references public.products(id) on delete cascade,
  last_seen_at  timestamptz not null default now(),
  last_action   text not null default 'seen' check (last_action in ('seen','saved','passed')),
  primary key (user_id, product_id)
);

create table public.user_events (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users(id) on delete cascade,
  product_id  uuid,
  event_type  text not null,
  session_id  uuid,
  created_at  timestamptz not null default now(),
  metadata    jsonb not null default '{}'
);
```

**نمط السياسات (مثال `saved_products`)، مع التغليف بـ`select` للأداء [S2]:**

```sql
alter table public.saved_products enable row level security;
revoke all on table public.saved_products from anon, authenticated;
grant select, insert, delete on table public.saved_products to authenticated;

create policy saved_select on public.saved_products
  for select to authenticated using ((select auth.uid()) = user_id);
create policy saved_insert on public.saved_products
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy saved_delete on public.saved_products
  for delete to authenticated using ((select auth.uid()) = user_id);
```

**مساعد التمييز بين المجهول والمسجَّل (جاهز للميزات التي تتطلب حساباً):**

```sql
create or replace function private.is_permanent_user()
returns boolean language sql stable
set search_path = '' as $$
  select coalesce((select auth.jwt()) ->> 'is_anonymous', 'false') <> 'true'
$$;

-- مثال سياسة Restrictive لا تتجاوزها سياسة أخرى [S7]
-- create policy permanent_only on public.<table> as restrictive
--   for all to authenticated using ((select private.is_permanent_user()));
```

> **تنبيه:** الـClaim في JWT لا يتحدّث إلا بعد تجديد الجلسة بعد الترقية؛ وإلا قد ترى الطلبات خطأ `42501` [S7]. لذلك على التطبيق استدعاء تحديث الجلسة مباشرة بعد ربط الهوية (تعليمة في القسم 6.4).

### 5.4 بقية الجداول

| الجدول | Schema | الأعمدة الأساسية | ملاحظات |
|---|---|---|---|
| `notification_preferences` | public | `user_id`, `push_enabled`, `categories`, `quiet_hours`, `timezone`, `updated_at` | `quiet_hours` و`timezone` لإرسال في وقت مناسب (MB 5.9) |
| `push_tokens` | public | `id`, `user_id`, `push_token`, `platform`, `last_seen_at` | فريد على `(user_id, push_token)`؛ يُحذف الرمز عند فشل التسليم الدائم |
| `feedback` | public | `id`, `user_id`, `category`, `message`, `screen`, `app_version`, `created_at` | إدراج فقط بمعرف المستخدم نفسه |
| `subscriptions` | public | `user_id`, `provider` (stripe/apple/google), `provider_subscription_id`, `status`, `current_period_end`, `updated_at` | قراءة لصاحبها؛ **لا كتابة من العميل** |
| `customers` | private | `user_id`, `stripe_customer_id` | ربط Stripe بالمستخدم |
| `stripe_events` | private | `event_id` (PK), `type`, `received_at`, `processed_at` | Idempotency للـWebhook |
| `assistant_usage` | private | `user_id`, `day`, `calls`, `tokens` | حصص يومية وضبط التكلفة |
| `merchant_feed_runs` | private | `id`, `merchant_id`, `started_at`, `finished_at`, `status`, `items_seen`, `items_failed`, `error_summary` | يلبّي MB 6.2 (تسجيل أخطاء المزامنة) |
| `feed_staging` | private | `run_id`, `merchant_id`, `external_product_id`, `payload jsonb`, `row_error` | منطقة تجميع قبل الـUpsert |
| `product_embeddings` | private | `product_id`, `image_id`, `embedding vector(N)`, `model_version` | P3؛ بُعد `N` حسب نموذج الصور المختار |
| `app_config` | public | `key`, `value jsonb` | يضم `min_supported_app_version` وأعلام تعطيل الميزات؛ قراءة فقط للتطبيق |

### 5.5 مصفوفة الصلاحيات (RLS)

الأعمدة: **A** = مستخدم مجهول (دور `authenticated`)، **P** = مستخدم بحساب، **S** = الخدمة (Secret key). دور `anon` لا يملك أي صلاحية.

| الجدول | A | P | S |
|---|---|---|---|
| `merchants`, `products`, `product_offers`, `product_images`, `product_variants` | قراءة | قراءة | كامل |
| `profiles`, `user_preferences` | قراءة/كتابة لصفّه | نفسه | كامل |
| `saved_products` | قراءة/إدراج/حذف لصفوفه | نفسه | كامل |
| `user_seen_products` | قراءة/إدراج/تعديل لصفوفه | نفسه | كامل |
| `user_events` | إدراج فقط بمعرفه | نفسه | كامل |
| `feedback` | إدراج بمعرفه (+ قراءة صفوفه اختيارياً) | نفسه | كامل |
| `notification_preferences`, `push_tokens` | كتابة صفوفه | نفسه | كامل |
| `subscriptions` | قراءة صفّه | قراءة صفّه | كامل |
| `app_config` | قراءة | قراءة | كامل |
| جداول `private` | لا شيء | لا شيء | كامل |

> **تحقق دائماً:** كل خلية "لا شيء" أو "نفسه" يجب أن يقابلها اختبار pgTAP، مع **حسابَي مستخدمَين مختلفين** على الأقل لإثبات العزل (سؤال التقديم الذي طرحه إعلان Backend نفسه).

### 5.6 الاحتفاظ والحذف

- `user_events`: سياسة احتفاظ زمنية (المدة تُحسم قانونياً) عبر Cron، ويُنصح بتقسيم الجدول شهرياً إن كبر. **[عام]**
- المجهولون القدامى: مهمة Cron دورية تحذف من `auth.users` المجهولين غير النشطين، وتتسلسل الحذوف عبر `on delete cascade`. المثال المنشور يحذف المجهولين الأقدم من 30 يوماً؛ مدتنا تُضبط حسب هدف الاحتفاظ لأن حذفهم يمسح محفوظاتهم [S6].
- حذف الحساب: Edge Function بالـSecret key تحذف المستخدم من `auth.users` (فتتسلسل الصفوف) وتلغي اشتراك Stripe وتحذف رموز الإشعارات؛ تُستدعى من التطبيق (شرط Apple، انظر MB 11).

---

## 6. عقد الربط بين Mobile وBackend (API Contract)

### 6.1 قواعد عامة

1. **الإصدارات:** كل نقطة عامة بصيغة `*_v1`. التطبيقات المثبتة عند المستخدمين تبقى حية أسابيع بعد النشر، فالتغييرات **إضافية فقط**، وأي كسر يعني `v2` جنباً إلى جنب. **[اقتراح]**
2. **حد أدنى للإصدار:** جدول `app_config` فيه `min_supported_app_version`؛ التطبيق يقرأه عند الفتح ويعرض شاشة "حدّث التطبيق" إن لزم، مع مفتاح إيقاف لكل ميزة (مساعد، صوت، بحث صور). **[اقتراح]**
3. **الأسعار:** تُرجع كنص رقمي مع العملة (`"49.99"` + `"EUR"`) لتجنب أخطاء الفاصلة العائمة، والتنسيق حسب Locale يتم في التطبيق (MB 5.12).
4. **التوفر:** يُرجع `available` فقط للعناصر المتحقق منها ضمن مدة صلاحية الشريك؛ وغير ذلك لا يدخل الموجز، ويُعرض في التفاصيل بحالة `unknown` مع `checked_at` (مبدأ P4).
5. **Cursor:** مغلَّف (Opaque) من التطبيق؛ يتغير شكله داخلياً دون كسر العقد.
6. **الأخطاء:** رموز ثابتة نصية (`RATE_LIMITED`, `PRODUCT_UNAVAILABLE`, `MARKET_UNSUPPORTED`, `UPGRADE_REQUIRED`, `NOT_ALLOWED`) تُترجم في التطبيق؛ لا رسائل نصية من الخادم للمستخدم.
7. **المفاتيح:** التطبيق يستخدم Publishable key وجلسة المستخدم فقط [S4].

### 6.2 جدول النقاط (مرتبط بأقسام MB)

| ميزة التطبيق (MB) | نقطة الباكند | النوع | المصادقة | المدخلات الأساسية | المخرجات الأساسية | الأولوية |
|---|---|---|---|---|---|---|
| فتح التطبيق / الهوية (5.14) | `auth.signInAnonymously` + CAPTCHA | Supabase Auth | — | رمز CAPTCHA | جلسة | P0 |
| الإعداد الأولي | `get_app_config_v1` (أو قراءة `app_config`) | جدول | A/P | — | `min_supported_app_version`، أعلام الميزات | P0 |
| Discover Feed (5.1، 5.2) | `get_feed_v1` | RPC | A/P | `country`, `limit`, `cursor`, `feed_session_id` | `items[]`, `next_cursor`, `feed_session_id` | P0 |
| Product Detail (5.3) | `get_product_v1` | RPC | A/P | `product_id`, `country` | منتج + صور + عرض + Variants + `checked_at` | P0 |
| حفظ/إلغاء (5.8) | `saved_products` | جدول | A/P | `product_id` | — | P0 |
| قائمة المحفوظات (5.8) | `list_saved_v1` | RPC/View | A/P | `country`, `cursor` | عناصر بحالة توفر **حالية** | P0 |
| الانتقال للشريك (5.10) | قراءة `affiliate_url` من العرض + حدث | جدول + حدث | A/P | `offer_id`, `click_id` | رابط | P0 |
| تسجيل الأحداث (5.13، 10.1) | `ingest_events_v1` | RPC | A/P | مصفوفة أحداث (حد أقصى لحجم الدفعة) | عدد المقبول | P0 |
| بحث نصي (5.4) | `search_products_v1` | RPC | A/P | `q`, فلاتر، `country`, `cursor` | نفس شكل بطاقة الموجز | P1 |
| التفضيلات (P1 في MB 8) | `user_preferences` | جدول | A/P | فئات، علامات، سعر | — | P1 |
| ملاحظات (5.13) | `feedback` | جدول | A/P | نوع، رسالة، شاشة، إصدار | — | P1 |
| المساعد (5.6) | `assistant-query` | Edge Function | A (حصة أقل)/P | `text`, `locale`, `country` | `filters`, `items[]`, `explanation` | P2 |
| الصوت (5.5) | STT: على الجهاز أو `stt-proxy` | قرار مفتوح | A/P | صوت | نص (يُراجَع قبل الإرسال) | P2 |
| الإشعارات (5.9) | `push_tokens` + `notification_preferences` | جداول | A/P | رمز، فئات، منطقة زمنية | — | P2 |
| تشابه الصور (5.7) | `similar_products_v1` (من منتج) / `image-search` (صورة مرفوعة) | RPC / Edge Function | A/P | `product_id` أو صورة | عناصر مرتبة | P3 |
| اشتراك الويب (5.11) | `stripe-checkout` ثم قراءة `subscriptions` | Edge Function + جدول | **P فقط** | خطة | رابط دفع | P3 |
| حذف الحساب (11) | `delete-account` | Edge Function | P (وA) | تأكيد | — | **قبل Beta** |

### 6.3 شكل بطاقة الموجز (مقترح)

```json
{
  "items": [
    {
      "product_id": "uuid",
      "offer_id": "uuid",
      "title": "…",
      "brand": "…",
      "image": { "url": "…", "width": 800, "height": 1000 },
      "price": { "amount": "49.99", "currency": "EUR" },
      "merchant": { "id": "uuid", "name": "…" },
      "availability": { "status": "available", "checked_at": "2026-12-17T08:00:00Z" },
      "saved": false
    }
  ],
  "next_cursor": "opaque",
  "feed_session_id": "uuid"
}
```

الأبعاد (`width/height`) تُرسل مع الصورة لأن MB 9.1 تشترط حجز المساحة قبل التحميل لمنع القفز.

### 6.4 أحداث التحليل (مرجع مشترك مع MB 10.1)

| الحدث | حقول إلزامية | ملاحظة |
|---|---|---|
| `app_open` | `session_id`, `app_version` | |
| `onboarding_completed` | `session_id` | |
| `feed_impression` | `product_id`, `position`, `feed_session_id` | يُجمَّع دفعات؛ لا يُكتب صفاً صفاً [MB 10.1] |
| `product_view` | `product_id` | |
| `product_saved` / `product_passed` | `product_id` | يحدّث `user_seen_products` |
| `search_submitted` | `query_length`, `filters_count`, `results_count` | **لا يُخزَّن نص البحث الخام** افتراضياً (خصوصية) **[اقتراح]** |
| `voice_search_started` | `session_id` | بلا صوت |
| `merchant_outbound_clicked` | `offer_id`, `click_id` | `click_id` عشوائي، لا يحمل `user_id` |
| `notification_opened` | `notification_type` | |
| `feedback_submitted` | `category` | |
| `app_error` | `screen`, `error_code`, `app_version` | بلا بيانات شخصية |
| `subscription_started`, `purchase_completed` | `plan` | P3 |

### 6.5 ملاحظات ربط تنفيذية لفريق Mobile

- بعد ترقية المجهول إلى حساب: استدعِ **تحديث الجلسة** فوراً قبل أي طلب آخر، وإلا ظهرت أخطاء `42501` [S7].
- أضف فلتر `user_id` صريحاً في استعلامات الجداول الخاصة، ولا تعتمد على RLS للتصفية؛ هذا أسرع [S2].
- لا تستخدم مفتاحاً يبدأ بـ`eyJ` ولا `service_role` في أي ملف يُشحن مع التطبيق [S4].
- عند الحصول على `UPGRADE_REQUIRED` أو `min_supported_app_version` أعلى من إصدارك، أظهر شاشة التحديث ولا تعطّل بصمت.

---

## 7. وحدات الباكند بالتفصيل

### 7.1 الهوية (Auth)

**التدفق:**

1. التطبيق يستدعي تسجيل الدخول المجهول مع رمز CAPTCHA (أو Turnstile) [S6].
2. Trigger على `auth.users` ينشئ صف `profiles` و`user_preferences` و`notification_preferences` بقيم افتراضية. **[عام]**
3. عند الرغبة في حساب: ربط هوية (بريد أو مزوّد اجتماعي) بنفس المستخدم، فيبقى `user_id` نفسه وتبقى المحفوظات. بعدها **تحديث الجلسة** [S6, S7].
4. حالة الدخول إلى حساب **موجود** من جهاز فيه مستخدم مجهول: المستخدمان مختلفان، فيلزم دمج بيانات المجهول (محفوظات/تفضيلات) في الحساب بدالة خلفية يستدعيها التطبيق قبل التبديل. التوثيق يذكر الحاجة للدمج دون أن يوفّر آلية جاهزة [S6]. **[اقتراح]**

**ضوابط إساءة الاستخدام:**

- CAPTCHA مفعّل على المجهول؛ والحد الافتراضي 30 طلباً/ساعة/IP يُراجع مع واقع الشبكات الجوالة المشتركة (قد يشترك أناس كثر في IP واحد) [S6].
- مهمة تنظيف دورية (Cron) للمجهولين غير النشطين، **المدة مؤقتة** وتُضبط بعد قياس عودة المستخدمين [S6]:

```sql
-- مسوّدة: تُجدول عبر pg_cron وتُختبر قبل التفعيل
delete from auth.users
where is_anonymous is true
  and coalesce(last_sign_in_at, created_at) < now() - interval '30 days';
```

- **الحد من الحفظ للمجهول** (مثلاً عدد أقصى للمحفوظات) عبر Trigger لمنع تضخيم الجدول. **[اقتراح]**

### 7.2 استيراد الكتالوجات (Ingestion)

**الهدف في MVP:** مصدر أو مصدران حقيقيان أو Dataset مرخَّص، بنفس البنية التي ستحمل "مئات الكتالوجات" لاحقاً (مبدأ P9). لا يُدّعى وجود مئات التكاملات (MB 6.1).

**المراحل (مبنية على [S18, S10]):**

```text
Cron ─► الطابور feed_jobs ─► عامل "جلب": يحمّل الملف/الصفحة إلى Storage (خام)
                          ─► عامل "تحليل": يقرأ دفعة (N صف) ─► تحقق لكل صف ─► feed_staging
                          ─► عامل "دمج": Upsert للمتغير ─► العروض والصور والـVariants
                          ─► "إخفاء الغائب" (فقط بعد اجتياز التحقق)
                          ─► إغلاق التشغيل merchant_feed_runs
                          ─► (P3) إضافة مهام Embeddings
```

**القواعد:**

1. **محوّل (Adapter) لكل مصدر** يحوّل صيغة الشريك إلى صيغة موحدة؛ بقية الخط لا تعرف الشريك.
2. **دفعات صغيرة** لتبقى تحت حد CPU (2 ثانية) ومدة العامل [S8]. الملفات الضخمة جداً قد تحتاج عاملاً خارجياً بدل Edge Function؛ يُقرر عند قياس أول ملف حقيقي. **[اقتراح]**
3. **التسليم المكرر:** كل مهمة تتحقق من حالة التشغيل قبل العمل، فإعادة تسليم رسالة منتهية لا تؤثر [S18].
4. **التحقق لكل صف:** الصف الفاسد يُسجَّل في `feed_staging.row_error` ولا يُسقط الملف؛ وتُحسب `items_failed`.
5. **المصدر والوقت:** كل عرض يحمل `source_updated_at` (وقت المصدر) و`last_checked_at` (وقت تحققنا).
6. **عدم دمج منتجات المتاجر المختلفة تلقائياً** (MB 7.3).

**Upsert مع تخطي غير المتغير [S18] (مسوّدة):**

```sql
insert into public.products as p
  (merchant_id, external_product_id, title, description, brand, category, canonical_url, content_hash)
select s.merchant_id, s.external_product_id,
       s.payload->>'title', s.payload->>'description', s.payload->>'brand',
       s.payload->>'category', s.payload->>'url', s.payload->>'hash'
from private.feed_staging s
where s.run_id = $1 and s.row_error is null
on conflict (merchant_id, external_product_id) do update
  set title = excluded.title, description = excluded.description,
      brand = excluded.brand, category = excluded.category,
      canonical_url = excluded.canonical_url,
      content_hash = excluded.content_hash,
      is_active = true, updated_at = now()
  where p.content_hash is distinct from excluded.content_hash
     or p.is_active = false;      -- يعيد تفعيل منتج عاد إلى الملف
```

**إخفاء الغائب (لا حذف) بعد تحقق الملف:**

```sql
-- شروط التنفيذ في العامل قبل هذا الاستعلام:
--  1) الملف كامل (full feed) واجتاز التحقق،
--  2) عدد الصفوف ضمن نطاق معقول مقارنةً بالتشغيل السابق (النطاق يُقاس لا يُخمَّن)،
--  3) نسبة الصفوف الفاسدة دون حد يحدَّد بعد Baseline.
update public.products p
set is_active = false, updated_at = now()
where p.merchant_id = $2 and p.is_active
  and not exists (
    select 1 from private.feed_staging s
    where s.run_id = $1 and s.merchant_id = p.merchant_id
      and s.external_product_id = p.external_product_id
      and s.row_error is null);
```

إن فشل شرط من الشروط، يُوسَم التشغيل `rejected` ويبقى الكتالوج كما هو، ويُنبَّه الفريق. **ملف مبتور لا يجب أن يخفي نصف المتجر** [S18]. (إن كبر الملف حتى أبطأ الاستعلام، تُضاف `last_seen_run_id` على `products`. **[اقتراح]**)

**الحداثة والتحقق من التوفر قبل العرض (يحقق مبدأ P4):**

- **المستوى 1 — مدة الصلاحية:** المنتج لا يدخل `feed_candidates` إلا إن كان العرض `available` و`last_checked_at` ضمن `freshness_ttl` الخاصة بالشريك (7.3). ما تجاوز ذلك يصبح فعلياً `unknown` في الواجهة.
- **المستوى 2 — تحديث بالأولوية:** المنتجات المرشحة للظهور أو المحفوظة تحظى بتحديث أسرع من الباقي (طابور أولوية) إن كان المصدر يدعم فحص منتج منفرد.
- **المستوى 3 — فحص لحظة العرض:** لا يُنفَّذ إلا إن وفّر الشريك API سريعاً ومسموحاً؛ وإلا يبقى المستوى 1 هو الضمان.
- مدة `freshness_ttl` الافتراضية (24 ساعة في الـDDL) **قيمة مؤقتة** وليست توصية، تُضبط بعد قياس معدل تغير الأسعار لدى كل شريك.

**Cron والطابور (مسوّدة، تتغير حسب واجهة pgmq/Queues في مشروعك):**

```sql
select pgmq.create('feed_jobs');
select cron.schedule('enqueue-due-feeds', '*/15 * * * *',
  $$ select private.enqueue_due_feeds() $$);   -- دالة تضيف رسالة لكل شريك مستحق
```

الجدولة والطوابير تُعرَّف في Migration لتتطابق البيئات [S21].

### 7.3 الموجز والترتيب (Feed v0)

**مبدأ:** قواعد شفافة قابلة للقياس (P7). لا يوصف بأنه "ذكي" ولا "يتعلم" ما دام قواعد ثابتة.

**مجموعة المرشحين (View بـ`security_invoker`):**

```sql
create view public.feed_candidates with (security_invoker = true) as
select p.id as product_id, o.id as offer_id, p.merchant_id, p.category, p.brand,
       o.country_code, o.currency_code, o.price_amount, o.last_checked_at
from public.products p
join public.product_offers o on o.product_id = p.id
join public.merchants m on m.id = p.merchant_id
where p.is_active and m.is_enabled
  and o.availability_status = 'available'
  and o.last_checked_at > now() - m.freshness_ttl;
```

**عوامل الترتيب (من MB 6.3) وكيف تُترجم:**

| العامل | التنفيذ | حالة |
|---|---|---|
| التوفر في سوق المستخدم | شرط في الـView + `country_code` | حد (فلتر) |
| ملاءمة الفئة/الاهتمامات | تطابق `category/brand` مع `user_preferences` يمنح وزناً | وزن |
| حداثة التحقق | وزن أعلى كلما قرب `last_checked_at` | وزن |
| التشابه مع المحفوظات | v1 لاحقاً (يتطلب Embeddings أو تطابق فئات) | لاحقاً |
| التنويع | سقف لكل شريك/فئة داخل الصفحة | قاعدة |
| تقليل التكرار | `not exists` على `user_seen_products` | فلتر |

**الأوزان** تُخزَّن في جدول إعداد (`ranking_config`) لا في الشيفرة، فتتغير دون إصدار تطبيق (مبدأ MB 6.3). قيمها الأولى **تجريبية** وتُضبط بعد Baseline.

**الصفحات (Keyset لا OFFSET):** المؤشر هو `(score, product_id)`، والمقارنة بالصف `(score, product_id) < (cursor_score, cursor_id)` مع ترتيب تنازلي. **[عام]**

**التنويع داخل الصفحة (خوارزمية، لا SQL كاملاً):**

1. اجلب أفضل `limit × k` مرشحاً بعد المؤشر (واستبعد المشاهَد).
2. طبّق سقف الشريك/الفئة **داخل هذه النافذة** (ترقيم `row_number` بالتقسيم).
3. أرجع أول `limit` عنصراً؛ المؤشر من آخر عنصر مُرجَع؛ ما استُبعد بالسقف يبقى مؤهلاً للصفحة التالية.

(`k` وقيم السقف مؤقتة وتُضبط بالقياس.)

**الاستقرار:** نفس `feed_session_id` يعطي ترتيباً متسقاً بين الصفحات (لا عشوائية غير مثبتة)، وإلا ظهر المنتج مرتين أو اختفى بين صفحتين. **[اقتراح]**

**الأداء:** قبل أي تحسين، شغّل `EXPLAIN ANALYZE` على `get_feed_v1` مع RLS وبدونها، وراجع Performance Advisor [S2, S15]. والفهارس المقترحة في 5.2 نقطة بداية فقط.

### 7.4 البحث النصي (P1)

- **المسار الأساسي:** بحث نصي كامل في Postgres (FTS) على العنوان والعلامة والفئة، مع `pg_trgm` لتصحيح الأخطاء الإملائية البسيطة، وفلاتر (سعر، فئة، شريك، سوق). **[عام]**
- **اللغات:** كتالوج بأربع لغات محتملة (MB 2.3) يعني ألا تكفي إعدادات لغة واحدة. الخيار الأبسط: `simple` بعد إزالة التشكيل، والأدق: إعداد لغة لكل منتج. يُحسم بعد تأكيد لغات Beta (سؤال مفتوح). **[اقتراح]**
- **فخ معروف:** الدالة `unaccent` ليست Immutable، فلا تعمل مباشرة داخل عمود مولَّد (`generated`) أو فهرس تعبيري. الحل: دالة غلاف Immutable أو تحديث العمود عبر Trigger. **[عام — يُتحقق محلياً]**
- نتائج البحث بنفس شكل بطاقة الموجز وبنفس قواعد الأهلية (توفر وحداثة).

### 7.5 المساعد الذكي (P2)

**الهدف:** تحويل طلب بلغة طبيعية إلى استعلام منضبط (MB 5.6، 6.4). لا يكتب النموذج أسعاراً ولا يؤكد توفراً.

**التدفق:** `assistant-query` (Edge Function، التحقق من JWT مفعّل) ←

1. تحقق الحصة اليومية من `assistant_usage` (حد أقل للمجهول).
2. استدعاء مزوّد LLM بمخرجات **JSON وفق Schema** فقط (`category`, `color`, `brand`, `min_price`, `max_price`, `currency`, `needs_clarification`).
3. **تحقق Schema صارم** من الرد؛ الفشل = رد "لم أفهم" أو رجوع إلى البحث النصي العادي.
4. استدعاء `search_products_v1` **بعميل يحمل رأس `Authorization` الخاص بالمستخدم** وبالمفتاح العام، لا بالـSecret key، فتسري RLS وقواعد الأهلية.
5. شرح قصير يُبنى من **حقول النتيجة المرجعة** (قالب أو نموذج مقيَّد بها).

```ts
// supabase/functions/assistant-query/index.ts — مسوّدة هيكلية
Deno.serve(async (req) => {
  const authHeader = req.headers.get('Authorization')!;            // JWT المستخدم
  const publishable = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')!)['default']; // [S5]
  const db = createClient(Deno.env.get('SUPABASE_URL')!, publishable, {
    global: { headers: { Authorization: authHeader } },            // RLS تسري
  });
  // 1) حصة يومية (عبر RPC بصلاحية خلفية محدودة أو عميل Secret داخل دالة منفصلة)
  // 2) نداء LLM بمخرجات JSON، بمهلة قصيرة وإعادة محاولة محدودة
  // 3) تحقق Schema؛ عند الفشل: رد "غير مفهوم" أو بحث نصي
  // 4) const { data } = await db.rpc('search_products_v1', filters)
  // 5) رد: { filters, items: data, explanation } — من حقول data فقط
});
```

**ضوابط:**

- **نصوص المنتجات بيانات غير موثوقة:** وصف المنتج قد يحوي تعليمات خبيثة؛ لا يوضع في موضع التعليمات ولا يُنفَّذ كأمر (Prompt Injection). **[عام]**
- مفاتيح LLM أسرار Edge Function (حد 100 سر، 48KiB للسر [S8, S9])؛ لا شيء منها في التطبيق.
- لا ترسل بيانات شخصية غير لازمة للمزوّد؛ حدّد منطقة المعالجة واتفاقية معالجة البيانات ومدة الاحتفاظ (MB 11).
- سجّل الاستهلاك (رموز/تكلفة) لكل مستخدم/يوم في `assistant_usage` لضبط التكلفة (إعلان Backend يذكر "cloud costs").
- مفتاح إيقاف في `app_config` لتعطيل المساعد دون إصدار تطبيق.

### 7.6 الصوت وتحويله إلى نص (P2)

لم يُبحث اختيار المزوّد هنا. المعيار الحاكم من MB 5.5: **جودة عالية** مع مراجعة المستخدم للنص قبل البحث. خياران يُقارنان عند التنفيذ:

| المعيار | على الجهاز | عبر مزوّد سحابي (وسيط `stt-proxy`) |
|---|---|---|
| الخصوصية | الصوت لا يغادر الجهاز | الصوت يُرسل لطرف ثالث: DPA ومنطقة ومدة احتفاظ |
| الجودة واللغات | تتفاوت بين الأجهزة واللغات | أعلى غالباً وأكثر اتساقاً (يُقاس) |
| التكلفة | صفر على الخادم | تكلفة لكل دقيقة |
| حالات الفشل (MB 5.5) | تغطيها خدمات النظام | تضيف فشل الشبكة والحصص |

**القاعدة الثابتة:** الباكند **لا يخزن التسجيلات الصوتية**؛ يعيد النص فقط.

### 7.7 تشابه الصور (P3)

**نمطان:** (أ) "منتجات مشابهة" لمنتج في الموجز، وهو الأرخص لأن المتجه محسوب مسبقاً ولا يتطلب نموذجاً وقت الطلب. (ب) رفع المستخدم صورة، وهو الأغلى وله اعتبارات خصوصية.

**خط التوليد:** عند إضافة/تغيير صورة منتج ← مهمة في طابور `embedding_jobs` ← Cron يجمّعها ← Edge Function تستدعي نموذج الصور وتكتب في `private.product_embeddings` [S11].

**الفهرسة والبحث:**

- فهرس **HNSW** بـ`vector_cosine_ops` ويمكن بناؤه من البداية [S12].
- نموذج CLIP يعطي 512 أو 768 بُعداً حسب النسخة؛ بُعد الأعمدة يتبع النموذج المعتمد ولا يُغيَّر إلا بإعادة توليد كل المتجهات [S13, S23].
- البحث مع فلتر السوق/التوفر يحتاج `hnsw.iterative_scan` (معطّل افتراضياً) وإلا قد تقل النتائج [S12]. يُجرَّب ويُقاس.
- النتائج تقريبية؛ تُراقَب جودتها (MB 6.5) باستعلامات اختبار ثابتة.

**الصور المرفوعة من المستخدم:** قد تحتوي وجوهاً أو بيانات شخصية. المقترح: معالجة مؤقتة وعدم التخزين، ومراجعة قانونية قبل الإطلاق خاصة مع القاصرين. **[اقتراح]**

### 7.8 الإشعارات (P2)

- **التخزين:** `push_tokens` و`notification_preferences` (فئات، ساعات هدوء، منطقة زمنية).
- **المحفزات** (إعلان Backend: "push and alert triggers"): جدولة Cron ← طابور `notification_jobs` ← عامل يختار المستخدمين المؤهلين (موافقة + فئة + ضمن ساعات مسموحة + سقف يومي) ← يرسل عبر خدمة الإشعارات.
- **أنواع** (MB 5.9): منتجات جديدة ضمن اهتمام اختاره المستخدم، تحديث حالة محفوظ، رسائل Beta تشغيلية، تذكير اختياري.
- **حماية المستخدم:** سقف لعدد الإشعارات، ولا إشعار بلا موافقة صريحة، وحذف الرمز عند فشل التسليم الدائم.
- خدمة الإرسال (Expo Push أو غيرها) قرار تنفيذي؛ التطبيق مبني بـExpo (MB 2.1). **[عام]**

### 7.9 الاشتراكات (P3)

**مسار الويب (الأساسي المعلن، MB 5.11):**

1. `stripe-checkout` (Edge Function) **تتطلب مستخدماً بحساب** (تفحص `is_anonymous`) وتنشئ جلسة Stripe، وتحفظ ربط `customers` ← التطبيق يفتح الرابط.
2. `stripe-webhook` (Edge Function): تُنشر **بلا تحقق JWT** لأن Stripe لا يرسل JWT، **والتوقيع هو خط الدفاع الوحيد** فيُتحقق منه قبل أي عمل [S17, S25]. تقرأ الجسم **نصاً خاماً** ثم تتحقق [S26].
3. **Idempotency:** تسجّل `event_id` في `private.stripe_events` وتتخطى المكرر [S26].
4. تحدّث `subscriptions` (`status`, `current_period_end`) وفق أحداث الاشتراك؛ ولا تُحدَّث من العميل.
5. التطبيق **يقرأ** حالة الاشتراك من `subscriptions` (RLS: صفّه فقط).

**In-App Purchase (احتياطي، لاحقاً):** يملأ نفس جدول `subscriptions` بقيمة `provider` مختلفة بعد التحقق من الإيصال في الخادم، فيبقى مصدر الحقيقة واحداً. شروط Apple/Google تتغير بين الأسواق وتحتاج مراجعة وقت التنفيذ (MB 5.11).

### 7.10 استقبال الأحداث (Analytics ingestion)

- `ingest_events_v1`: يقبل دفعة، ويتحقق من **قائمة بيضاء** لأنواع الأحداث وحدٍّ أقصى لحجم الدفعة، ويُدخل `user_id` من `auth.uid()` لا من المدخلات.
- **قرار مفتوح:** أداة تحليلات منتج مخصصة، أم Postgres فقط. المقترح: الحالة التي تخدم الترتيب (المشاهَد/المحفوظ) في Postgres، والأحداث التحليلية في أداة التحليل أو في جدول مقسَّم بسياسة احتفاظ (MB 10.1).
- لا تُخزَّن نصوص بحث خام ولا بيانات شخصية في `metadata` افتراضياً.

---

## 8. المراقبة والتشغيل والنسخ الاحتياطي

### 8.1 المقاييس (بلا أهداف رقمية قبل Baseline — مبدأ P8)

| المقياس | الأهمية | مصدره |
|---|---|---|
| زمن `get_feed_v1` (توزيع الأزمنة) | يحكم سلاسة Swipe | سجلات Postgres/`pg_stat_statements` [S15] |
| نسبة نجاح تشغيل كل شريك + عدد الصفوف الفاسدة | سلامة الكتالوج | `merchant_feed_runs` |
| نسبة المنتجات القديمة (Stale) | تعريف MB 10.2 | استعلام على العروض مقابل `freshness_ttl` |
| عمق وعمر الطابور | تأخر الاستيراد/الإشعارات/Embeddings | لوحة Queues [S10] |
| أخطاء Edge Functions وحالات 504/546 | يكشف تجاوز حدود CPU/المدة | سجلات الدوال [S8] |
| استهلاك المساعد (رموز/تكلفة/مستخدم/يوم) | ضبط التكلفة | `assistant_usage` |
| معدل إنشاء المجهولين | يكشف إساءة الاستخدام | سجلات Auth |
| حجم القاعدة والـEgress والتخزين | التكلفة | لوحة المشروع |

**التنبيهات الأولية:** شريك فشل تشغيله متتالياً، طابور يكبر دون استهلاك، قفزة غير مفسرة في المجهولين، فشل Webhook متكرر، تكلفة LLM فوق السقف.

**ملاحظة سجلات:** حد السجلات الرسمي نحو 100 حدث/10 ثوانٍ لكل مشروع وطول الرسالة 10,000 حرف، فلا تُغرق السجلات بأحداث لكل صف [S8].

### 8.2 النسخ الاحتياطي والمتانة

- الأقراص بمتانة 99.8–99.9% افتراضياً؛ **PITR** لمقاومة فقدان القرص ويُوصى به إن توقعتَ قاعدة فوق 4GB؛ **Read Replicas** لمقاومة انقطاع التوفر [S15].
- **اختبر الاستعادة** فعلياً قبل Beta (إعلان Backend يذكر النسخ الاحتياطي، وMB 11 تشترط اختبار الاستعادة).
- الخطة المجانية قد تُوقَف عند الخمول فلا تصلح للإنتاج؛ والدعم وBranching وتحويل الصور في Pro فما فوق [S14, S15, S16].

### 8.3 الأسرار والحسابات

- الأسرار في Edge Functions (حد 100 سر؛ تُجمَّع في JSON أو تُحفظ في Vault عند تجاوز الحد، مع كلفة استعلام إضافية) [S9].
- MFA على حسابات Supabase، وأكثر من مالك للمنظمة [S15].
- مفتاح Secret يُدار مفتاحاً لكل عامل/وظيفة ويُدوَّر عند التسرب [S4].

---

## 9. البيئات والترحيلات (Migrations) وCI

**ثلاثة مشاريع منفصلة:** محلي (CLI)، Staging، إنتاج. لا تعديل للإنتاج من اللوحة [S16].

**سير العمل:**

1. `supabase init` ثم `supabase link`؛ و`supabase db pull` لإحضار ما صُنع عبر اللوحة إلى Migrations [S16].
2. كل تغيير في Migration جديد؛ **الـGrants وRLS في نفس الملف** [S1].
3. `supabase db reset` يعيد بناء القاعدة المحلية من الصفر لإثبات أن الـMigrations وحدها تكفي [S16].
4. اختبارات `supabase test db` (pgTAP) في CI على كل Pull Request [S1, S16].
5. نشر Staging من فرع `develop`، ثم الإنتاج من `main` عبر GitHub Actions بدل الجهاز المحلي [S16].
6. توليد أنواع TypeScript (`supabase gen types`) وفحص أنها محدّثة في CI؛ تُشارَك مع التطبيق لضمان الاتفاق على العقد [S16].
7. **Branching** (بيئات معاينة لكل PR) خيار للخطة Pro [S16].
8. بيانات **Seed** للكتالوج التجريبي في Staging/المحلي (MB المرحلة 0). بيانات إنتاج حقيقية لا تُنسخ للبيئات الأدنى دون إخفاء هوية.

**ترتيب النشر الآمن للعقد:** الباكند أولاً (إضافي)، ثم التطبيق، ثم إزالة القديم بعد انقراض الإصدارات القديمة (القسم 6.1).

---

## 10. مراجعة الأمان قبل Beta (يناير–فبراير 2027)

إعلان الوظيفة يذكر مرحلة "مراجعة نسخة Beta وتقوية ما يلزم". المؤسس يبني معظم التطبيق بأداة ذكاء اصطناعي، ومخاطر هذا النمط أن تُنتَج جداول بلا RLS أو سياسات مؤقتة مفتوحة، وهو ما تحذر منه أدوات الفحص الساكن لـSupabase [S28]. قائمة المراجعة الأولى:

| # | البند | كيف يُفحص | مصدر |
|---|---|---|---|
| 1 | RLS على **كل** جدول في أي Schema معرَّض | Security Advisor + استعلام على `pg_tables` | S1, S15 |
| 2 | سحب الصلاحيات الافتراضية من `anon, authenticated` ثم منح الضروري | فحص `information_schema.role_table_grants` | S1, S3 |
| 3 | لا سياسة `using (true)` على جدول خاص | قراءة السياسات | S1 |
| 4 | قائمة Exposed schemas لا تحوي `auth/storage/vault/realtime` | إعدادات Data API | S3 |
| 5 | Views على جداول خاصة بـ`security_invoker` | فحص `pg_views` | S20 |
| 6 | لا Materialized Views معرَّضة | فحص | S20 |
| 7 | دوال Definer: خارج Schema معرَّض، `search_path` ثابت، فحص `auth.uid()` | فحص `pg_proc` | S20 |
| 8 | `EXECUTE` على الدوال الجديدة مسحوب من `public` | فحص الصلاحيات | S3 |
| 9 | الجلسة المجهولة: CAPTCHA مفعّل + مهمة تنظيف + سياسات لا تفترض "مسجَّل = حساب" | إعدادات Auth + مراجعة السياسات | S6, S7 |
| 10 | المفاتيح: Publishable في التطبيق فقط، لا `service_role` ولا Secret في الريبو أو الحزمة | بحث في الشيفرة + حزمة التطبيق | S4 |
| 11 | خطة الانتقال من مفاتيح `anon/service_role` القديمة وتحديث `pg_net`/Webhooks لترويسة `apikey` | قائمة كل من يحمل المفتاح | S5 |
| 12 | Edge Functions: JWT مفعّل إلا `stripe-webhook` (توقيع إلزامي) | `config.toml` | S17, S25 |
| 13 | اختبارات pgTAP بمستخدمَين على كل جدول خاص | `supabase test db` | S1 |
| 14 | سياسات Storage على مستوى المجلد = معرّف المستخدم لأي رفع من المستخدم (إن وُجد) | مراجعة سياسات `storage.objects` | S28 |
| 15 | فهارس الأعمدة المستخدمة في السياسات + تغليف `auth.uid()` | Performance Advisor + مراجعة | S2, S15 |
| 16 | `statement_timeout` لدور `authenticated` | إعدادات الدور | S27 |
| 17 | نسخ احتياطي وPITR مفعّلان واستعادة مُجرَّبة | تجربة استعادة | S15 |
| 18 | MFA لحسابات Supabase وأكثر من مالك | الإعدادات | S15 |
| 19 | حذف الحساب يعمل ويتسلسل لكل الجداول | اختبار يدوي وآلي | MB 11 |
| 20 | `app_config` فيه `min_supported_app_version` ومفاتيح إيقاف | فحص | القسم 6.1 |
| 21 | الإفصاح عن روابط العمولة وحقوق استخدام الصور (شروط كل شبكة) | مراجعة العقود | MB 5.10 |
| 22 | سن الموافقة الرقمية وحاجز العمر حسب السوق (فرنسا 15، بلجيكا 13، سويسرا يلزم تحقق) | مراجعة قانونية | S19 |

---

## 11. خطة التنفيذ مرتبطة بمراحل MB

المراحل 0–6 هي مراحل MB القسم 12. الصف **B-Audit** يسبق Beta ويتزامن مع "مراجعة يناير–فبراير 2027" المعلنة.

| مرحلة MB | عمل Mobile (MB) | عمل Backend | معيار الإنجاز |
|---|---|---|---|
| **0 — الافتراضات** | فئة العرض، Swipe، الشاشات | حسم سؤالَي الهوية والعمر؛ Seed كتالوج مرخَّص؛ مشاريع Dev/Staging؛ هيكل `supabase/` | Schema 5.2–5.3 تعمل بـ`db reset`؛ اختبارات RLS للكتالوج والمحفوظات خضراء |
| **1 — Core Feed** | Expo، التنقل، Feed، الصور | الجلسة المجهولة+CAPTCHA؛ `feed_candidates` و`get_feed_v1` (v0)؛ `app_config`؛ مفاتيح Publishable | التطبيق يجلب موجزاً بلا Secret key؛ لا منتجات قديمة في الموجز |
| **2 — Product Actions** | التفاصيل، الحفظ، رابط الشريك | `get_product_v1`، `saved_products`، `user_seen_products`، `ingest_events_v1` | حفظ/إلغاء ثابت؛ الأحداث الأساسية تسجل مرة واحدة |
| **3 — Search & Localization** | البحث، الفلاتر، Locale/Currency | `search_products_v1`، FTS، `user_preferences`، أوزان `ranking_config`، `feedback` | البحث يحترم التوفر والحداثة والسوق |
| **4 — Smart Input** | STT، واجهة المساعد | `assistant-query` بمخرجات JSON وتحقق Schema؛ حصص؛ قرار STT | المساعد لا يعرض سعراً/توفراً خارج القاعدة (اختبار آلي) |
| **5 — Beta Readiness** | Crash، Push، اختبارات الأجهزة | **B-Audit (القسم 10)**؛ push worker؛ `delete-account`؛ PITR؛ لوحة مقاييس؛ تنبيهات | كل بنود القسم 10 مجتازة أو موثَّق استثناؤها؛ استعادة مجرَّبة |
| **6 — Advanced** | تكاملات، تشابه، اشتراكات | Adapters حقيقية+Cron+Queues؛ Embeddings+HNSW؛ Stripe Webhook | أول شريك حقيقي يدور بلا تدخل أسبوعاً؛ اشتراك ويب يعمل بتوقيع وIdempotency |

---

## 12. مصفوفة التتبع: إعلان Backend ← هذه الوثيقة ← MB

| من إعلان Backend (MB 2.2) | القسم هنا | القسم في MB |
|---|---|---|
| Supabase/Postgres في الاتحاد الأوروبي: نموذج بيانات، Auth، RLS، Storage | 1، 4، 5، 7.1، 10 | 6.6، 7، 11 |
| مئات كتالوجات الشركاء عبر APIs وAffiliate feeds | 7.2 | 6.1 |
| مخزون ومقاسات وأسعار حية؛ التحقق قبل العرض | 5.2، 7.2 (المستويات الثلاثة)، 7.3 | 6.2 |
| محرك الترتيب والتوصيات من مواصفات مكتوبة | 7.3 | 6.3 |
| تكامل LLM للمساعد | 7.5 | 5.6، 6.4 |
| بحث بتشابه الصور | 7.7 | 5.7، 6.5 |
| اشتراكات الويب (Stripe) | 7.9 | 5.11 |
| محفزات الإشعارات والتنبيهات | 7.8 | 5.9 |
| الأمان وGDPR بما فيها القاصرون | 3.12، 7.1، 10 | 5.14، 11 |
| النسخ الاحتياطي والمراقبة والتكاليف السحابية | 8 | 11 |
| تحليلات المنتج ولوحة Beta | 6.4، 7.10، 8.1 | 5.13، 10 |
| سؤال التقديم: كيف يرى كل مستخدم بياناته فقط | 5.1، 5.5، 10 | 6.6 |
| سؤال التقديم: مسار بيانات من مصادر كثيرة | 7.2 | 6.1 |

---

## 13. المصادر وحالة التحقق

**التاريخ:** جُمعت في 17 ديسمبر 2026. **الأولوية** لصفحات توثيق Supabase الرسمية؛ **المجتمعية** (مدونات ومستودعات) تُستخدم كمؤشر وتُجرَّب قبل الاعتماد.

| المعرّف | المصدر | الاستخدام | النوع |
|---|---|---|---|
| S1 | [Row Level Security](https://supabase.com/docs/guides/database/row-level-security) | تفعيل RLS، سحب الصلاحيات، سياسة لكل عملية، اختبارات pgTAP، Views | رسمي |
| S2 | [RLS performance](https://supabase.com/docs/guides/database/postgres/row-level-security-performance) | تغليف الدوال، الفهارس، الفلتر الصريح، القياس | رسمي |
| S3 | [Securing your API](https://supabase.com/docs/guides/api/securing-your-api) | Grants، تعريض الجداول، Schema مخصص، تنفيذ الدوال | رسمي |
| S4 | [API keys](https://supabase.com/docs/guides/api/api-keys) | Publishable/Secret، الأدوار، الإيقاف | رسمي |
| S5 | [Migrating to new API keys](https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys) | ترحيل المفاتيح، `apikey` في `pg_net`، متغيرات Edge | رسمي |
| S6 | [Anonymous sign-ins](https://supabase.com/docs/guides/auth/auth-anonymous) | المجهول، CAPTCHA، الحد، التنظيف، الدمج | رسمي |
| S7 | [Restrict anonymous access](https://supabase.com/docs/guides/auth/auth-anonymous/access-control.md) | `is_anonymous`، سياسات Restrictive، تحديث الجلسة | رسمي |
| S8 | [Edge Functions limits](https://supabase.com/docs/guides/functions/limits) | CPU 2 ثانية، المهلة، المدة، الأسرار، السجلات | رسمي |
| S9 | [Edge secrets limit workaround](https://supabase.com/docs/guides/troubleshooting/working-around-the-edge-function-secrets-limit) | تجميع الأسرار وVault | رسمي |
| S10 | [Queues](https://supabase.com/docs/guides/queues) و[Background jobs FAQ](https://supabase.com/kb/faqs/background-jobs/background-job-processing) | pgmq، ضمان التسليم، Cron | رسمي |
| S11 | [Automatic Embeddings](https://supabase.com/blog/automatic-embeddings) | خط توليد Embeddings بالطابور والـCron | رسمي (مدونة) |
| S12 | [HNSW indexes](https://supabase.com/docs/guides/ai/vector-indexes/hnsw-indexes) | HNSW، التصفية، `iterative_scan` | رسمي |
| S13 | [Image search with CLIP](https://supabase.com/docs/guides/ai/examples/image-search-openai-clip.md) | مثال بحث الصور | رسمي |
| S14 | [Storage image transformations](https://supabase.com/docs/guides/storage/serving/image-transformations) | تحويل الصور وWebP وحدود الخطة | رسمي |
| S15 | [Production checklist](https://supabase.com/docs/guides/deployment/going-into-prod) و[Security checklist](https://supabase.com/docs/guides/security/production-checklist) | المراجعات، PITR، الخطط، MFA | رسمي |
| S16 | [Managing environments](https://supabase.com/docs/guides/cli/managing-environments) و[Deployment](https://supabase.com/docs/guides/deployment/ci) | Migrations، CI، Branching | رسمي |
| S17 | [Stripe webhooks example](https://supabase.com/docs/guides/functions/examples/stripe-webhooks) | التحقق من التوقيع | رسمي |
| S18 | [Product catalog import backend (Encore)](https://encore.dev/articles/ecommerce-product-catalog-import-backend) | مبادئ استيراد الكتالوجات | مدونة هندسية (ثانوي) |
| S19 | [Digital age of consent (GDPR Local)](https://gdprlocal.com/digital-age-of-consent-under-the-gdpr/) · أ: [Europe Consommateurs](https://www.europe-consommateurs.eu/?p=873) · ب: [Bird & Bird — Belgium](https://childreninthedigitalworld.twobirds.com/home/belgium) | 16 افتراضي و13 حداً أدنى؛ فرنسا 15؛ بلجيكا 13 | ثانوي (جهة استهلاكية ومكتب قانوني) |
| S20 | [Supabase agent skills (SKILL.md)](https://raw.githubusercontent.com/supabase/agent-skills/main/skills/supabase/SKILL.md) | Views وDefiner والـSchemas | مستودع Supabase (إرشادات) |
| S21 | مقالان مجتمعيان: [Queue worker (Sucipto)](https://dev.to/suciptoid/build-queue-worker-using-supabase-cron-queue-and-edge-function-19di) و[Background jobs tested locally](https://dev.to/hugo_rus_630dd942fcf7cc62/supabase-background-jobs-tested-locally-cron-queues-http-from-sql-and-webhooks-3jm5) | نمط Cron→pg_net→Edge→Queue وMigrations | مجتمعي |
| S22 | [Supabase Vector module](https://supabase.com/modules/vector.md) | حد أبعاد HNSW | رسمي |
| S23 | [Image-based product search on Postgres+pgvector (Tencent Cloud)](https://www.tencentcloud.com/document/product/409/78754) | CLIP بـ768 بُعداً وبحث مختلط | مزوّد سحابي (ثانوي) |
| S24 | [Storage resizing & Smart CDN](https://supabase.com/blog/storage-image-resizing-smart-cdn) | الكاش والتسعير | رسمي (مدونة) |
| S25 | [Stripe webhook 401 on Edge Function](https://dev.to/webhookproof/stripe-webhook-returns-401-on-a-supabase-edge-function-heres-the-fix-and-the-step-after-it-1b1k) | `verify_jwt=false` للـWebhook | مجتمعي (ينقل عن التوثيق) |
| S26 | [Stripe webhook security (DEV)](https://dev.to/whoffagents/stripe-webhook-security-signature-verification-idempotency-and-local-testing-1lk3) | نص خام وIdempotency | مجتمعي |
| S27 | [supabase-prod-checklist (SKILL)](https://raw.githubusercontent.com/jeremylongshore/claude-code-plugins-plus-skills/HEAD/plugins/saas-packs/supabase-pack/skills/supabase-prod-checklist/SKILL.md) | `statement_timeout` | مجتمعي |
| S28 | [supabase-rls-check (PyPI)](https://pypi.org/project/supabase-rls-check/0.4.0/) و[Vibelocked #5](https://buttondown.com/vibelocked/archive/vibelocked-edition-5-anonymous-supabase-users/) | أخطاء شائعة: RLS مفقودة، Storage، المجهولون | مجتمعي |

### 13.1 ما لم يُتحقق منه أو يحتاج تأكيداً قبل الاعتماد

1. **تاريخ إيقاف مفاتيح `anon/service_role`:** مصادر Supabase تذكر "نهاية 2026" و"أوائل 2027"؛ الصفحة الأحدث تُعتمد.
2. **خطط الأسعار والحدود الدقيقة** (Pro، تحويل الصور، حدود Edge Functions المدفوعة) تتغير؛ تُراجع صفحة التسعير عند الشراء.
3. **توفر منطقة الاستضافة الأوروبية** المحددة واتفاقية معالجة البيانات (DPA) مع Supabase ومزوّدي LLM/STT/Embeddings: لم تُراجَع.
4. **سويسرا:** لا فحص لقانون nFADP ولا لسن الموافقة. **الولايات المتحدة** (إطلاق نوفمبر 2027): لم تُبحث قوانين الولايات.
5. **شروط شبكات Affiliate** بشأن تخزين الصور وعرضها وتخزين الأسعار مؤقتاً: لم تُراجَع (تحدد مصير 3.9 و7.2).
6. **واجهة pgmq/Queues الدقيقة** (أسماء الدوال والمخطط العام) وأمثلة الشيفرة هنا **مسوّدات هيكلية** لم تُشغَّل.
7. **الحد الافتراضي للـIP (30/ساعة)** قد يؤثر على مستخدمي الشبكات الجوالة المشتركة؛ يُقاس في Beta.
8. **البحث متعدد اللغات** (إعدادات FTS للفرنسية والألمانية والهولندية والإنجليزية): لم يُبحث تفصيلاً.
9. معلومات حول الفتح الآلي لـserendy.ai وخيط Hacker News بقيت غير محققة (MB 15).

---

## 14. أسئلة مفتوحة للمؤسس

1. هل المسار الأول **مجهول ثم ترقية** (A3)، أم حساب منذ البداية؟ وما الحاجز العمري الذي يريده؟
2. أي **منطقة استضافة** أوروبية محددة، وهل لدى Supabase DPA موقّعة معكم؟
3. هل تسمح شروط الشركاء **بنسخ صور المنتجات إلى Storage** أم يجب البقاء على روابطهم؟ (يحدد 3.9 وتحويل الصور).
4. ما **أول شريك حقيقي** وبأي صيغة (API أم Feed ملف؟ حجم؟ دورية تحديث؟).
5. ما **مدة صلاحية** بيانات التوفر/السعر المقبولة لكل شريك؟ (تحدد `freshness_ttl` بدل 24 ساعة المؤقتة).
6. ما **مزوّد** LLM وSTT وEmbeddings المفضل، وهل المعالجة داخل الاتحاد الأوروبي شرط؟
7. هل **التوصيات شخصية** من البداية أم عامة؟ (تحدد ما يُسجَّل من سلوك وسياسة الاحتفاظ).
8. هل يُسمح بحفظ **نص البحث الخام**؟ (الافتراض هنا: لا).
9. ما سياسة **الاحتفاظ** بالأحداث وبالمجهولين غير النشطين؟
10. هل تُفضَّل أداة تحليلات منتج منفصلة عن Postgres؟
11. هل لـSerendy الحالية صلة بمشروع سابق بالاسم نفسه كتطبيق مواعدة (MB 15)؟ (يؤثر على سياسة الخصوصية وحقوق العلامة).
12. هل الشراء **دائماً عند الشريك**، أم يُدرس Checkout موحد لاحقاً؟ (يغيّر نطاق الباكند جذرياً؛ المفترض هنا: عند الشريك).

---

*نهاية وثيقة Backend Blueprint.*
