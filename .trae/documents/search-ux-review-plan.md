# Serendy — إعادة تصوير الشاشات + مراجعة تجربة صفحة البحث

> الحالة: خطة بانتظار الاعتماد. لا يُنفَّذ أي تعديل قبل الموافقة.
> النطاق المعتمد من المستخدم: (أ) حذف اللقطات القديمة وتصوير **جميع الصفحات** بأحجام محددة، (ب) مراجعة تجربة/راحة **صفحة البحث** بصفته خبير UI/UX + قراءة `Docs/` + مراجع خارجية + مراجعة الفلو، وإخراج **مراجعة + خطة إصلاحات قابلة للتنفيذ**.
> قرارات المستخدم: **أداة آلية أُنشئها وأشغّلها** (CDP)، **مراجعة + خطة إصلاحات**، **نفس المجلد بعد حذف القديمة** (`C:\Users\ameer\Desktop\shoots`).

---

## 1. الملخص التنفيذي

مسارَان مستقلان:

- **المسار (أ) — التصوير:** نبني أداة محلية `scripts/shoot.mjs` (Node مدمج، بلا أي حزم جديدة) تُشغّل Chrome عبر **CDP** وتلتقط **11 سطحًا × 4 أحجام × ثيمين = 88 لقطة** في مجلد `shoots` نفسه بعد حذف الـ 54 ملفًا القديمة (`step_*`). الأسماء منظّمة `{page}_{w}x{h}_{theme}.png`.
- **المسار (ب) — البحث:** راجعنا [SearchView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx) و[useSearchViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/viewmodel/useSearchViewModel.ts) مقابل `Docs/` (§6.3، §6.5، §6.7، §11) ومراجع خارجية، فوجدنا **5 فجوات تجربة/راحة قابلة للإصلاح الآن** بلا أي تغيير في العقود ولا مكتبات جديدة.

**نتيجة المراجعة المختصرة:** الهيكل سليم (شريط بحث مثبّت أعلى القائمة، عدّاد نتائج، حالة "لا نتائج" بزر مسح، FlashList v2، شرائح بمعيار DI §6.3). الفجوات محصورة في **الإيقاع البصري**، **هدف اللمس**، **وضوح الفلاتر المطبّقة**، و**راحة المساحة عند فتح الفلاتر/الكيبورد**.

---

## 2. تحليل الوضع الحالي

### 2.1 الملفات الأساسية

| الملف | الدور الحالي |
|---|---|
| [SearchView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx) | العرض الكامل: العنوان + شريط البحث + شريط التصنيفات + لوحة الفلاتر + العدّاد + قائمة النتائج |
| [useSearchViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/viewmodel/useSearchViewModel.ts) | الحالة + التصفية (`useMemo`) + فلاتر السعر/المتجر/التوفر + تحليل العبارة الطبيعية + تتبع التحليلات + التنقل |
| [search.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/app/(tabs)/search.tsx) | مُهيّئ رفيع: `useLocalSearchParams<{ q?: string }>()` → ViewModel → View |
| [useVoiceViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/viewmodel/useVoiceViewModel.ts) | `onSubmitSearch` = `router.dismissTo({ pathname: '/search', params: { q } })` |
| [tokens.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/tokens.ts) | المصدر الوحيد للتوكنات (`space`, `radius`, `touch`, `type`) |

### 2.2 الفلو الحالي للبحث (كما هو في الكود)

```
Discover (Mic) ──► /voice (formSheet)
                      └─ onToggleDemoRecording → status=review → onSubmitSearch
                                                   └─ router.dismissTo('/search?q=...')
Discover (Q)  ──► /search
Tab "Search"  ──► /search  ─► onChangeQuery (تصفية فورية عبر useMemo)
                            ├─ chips تصنيف (Single) / زر Filters (فتح اللوحة)
                            ├─ لوحة الفلاتر: Availability + Price + Store
                            └─ SearchResultCard ──► /product/[id]  (Back يعود إلى Search)
```

**نقاط سليمة يجب الحفاظ عليها:** شريط البحث **خارج** القائمة (مثبّت) لتفادي فقدان التركيز (درس محفوظ + تعليق صريح في الكود)، `FlashList` v2، خلايا `memo`، عدّاد نتائج، `ListEmptyComponent` بحالة "لا نتائج" + زر `Clear filters`، واحترام الحالات الإلزامية.

### 2.3 الفجوات المرصودة (مقابل `Docs/` ومراجع خارجية)

| # | الفجوة | الدليل في الكود | المرجع |
|---|---|---|---|
| F1 | فراغ النتائج كبير: `rowSeparator = 24px` | [SearchView.tsx#L379-L381](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx#L379-L381) | إيقاع قوائم النتائج (NN/g) |
| F2 | الشرائح بطول 36 **بلا توسيع لمس إلى 44** | [SearchView.tsx#L437-L443](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx#L437-L443) | **DI §6.3**: «36 مع هامش لمس موسّع إلى 44» |
| F3 | `chipRow` مُستخدَم بنمطين مختلفين (تمرير أفقي + `flexWrap`) | [L203](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx#L203) مقابل [L276](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx#L276) و[L419-L423](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx#L419-L423) | وضوح + `flexWrap` لا معنى له داخل ScrollView أفقي |
| F4 | الفلاتر المتقدمة (Price/Store/Availability) **غير مرئية** عند إغلاق اللوحة (عدّاد رقمي فقط) | `advancedFilterCount` [L134-L135](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx#L134-L135) | Baymard: الفلاتر المطبّقة يجب أن تكون مرئية وقابلة للإزالة |
| F5 | عند فتح الفلاتر + الكيبورد يتبقّى ارتفاع ضيق للنتائج (الرأس ثابت بالكامل) | بنية `header` [L148-L338](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx#L148-L338) | راحة المساحة على 320×568 |

### 2.4 حالة اللقطات والأداة

- `C:\Users\ameer\Desktop\shoots` = **54 ملفًا** بأسماء غير منظّمة (`step_2..step_28` + مشتقات `_media_0`/`_shot_N`)، بلا أبعاد/ثيم في الاسم.
- **أداة `shot.mjs` السابقة غير موجودة** في المستودع (كانت مؤقتة) → تُعاد كتابتها.
- بيئة التنفيذ المتحقَّقة: `node v24.16.0` (فيه `WebSocket` و`fetch` مدمجان → **لا حزم جديدة**)، `npx 11.13.0`، Chrome عند `C:\Program Files\Google\Chrome\Application\chrome.exe` ✅، Edge عند `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` ✅.
- درسان محفوظان: Chrome على ويندوز لا يصغّر تحت 504px → **`Emulation.setDeviceMetricsOverride`** إلزامي؛ و`CI=true` يعطّل watch في Metro → يُشغَّل خادم الويب مرة واحدة قبل الجولة.

### 2.5 خارج النطاق (مؤجّل صراحةً — لا يُنفَّذ الآن)

- **«المزيد»/الترقيم في Search** — موقوف على بيانات حقيقية (بند متبقٍّ #2 في [serendy-ux-audit-plan.md](file:///c:/Users/ameer/Desktop/Serendy/.trae/documents/serendy-ux-audit-plan.md)).
- **اقتراحات فورية (autocomplete) + آخر عمليات البحث** — تحتاج مصدر بيانات وقرار تصميمي (ليست في `Docs/`).
- **الترتيب (Sort)** — غير مطلوب في MB §5.4 ولا DI §6.5.
- **ربط قاعدة البيانات** — مؤجّل صريحًا بقرار المستخدم.

---

## 3. المسار (أ) — أداة اللقطات وإعادة تصوير جميع الصفحات

### 3.1 حذف اللقطات القديمة

- حذف **كل** الملفات الـ54 داخل `C:\Users\ameer\Desktop\shoots` مع الإبقاء على المجلد نفسه (لا حذف متكرر/مجلدات فرعية — لا توجد).
- التنفيذ عبر أداة حذف الملفات (Glob على `shoots/*.png|*.jpg` ثم حذف القائمة) قبل تشغيل الأداة.

### 3.2 الملف الجديد: `scripts/shoot.mjs`

أداة Node واحدة، **صفر تبعيات** (وحدات مدمجة فقط: `node:child_process`، `node:fs/promises`، `node:path`، `node:os`، `fetch` المدمج، `WebSocket` المدمج).

**المنطق:**
1. انتظار خادم الويب: poll على `http://localhost:8081` (retry ≤ 30s).
2. إطلاق Chrome بـ: `--headless=new --remote-debugging-port=9222 --user-data-dir=<tmp> --no-first-run --hide-scrollbars --force-color-profile=srgb --disable-gpu`. (الملف الشخصي المؤقت يضمن `localStorage` نظيفًا → الثيم الافتراضي `system`.)
3. اكتشاف CDP: `GET http://localhost:9222/json/version` → `webSocketDebuggerUrl`، أو `PUT /json/new` لإنشاء تبويب.
4. لكل (سطح × حجم × ثيم):
   - `Page.enable`
   - `Emulation.setDeviceMetricsOverride { width, height, deviceScaleFactor: 2, mobile: true }`
   - `Emulation.setEmulatedMedia { features: [{ name: 'prefers-color-scheme', value: 'light'|'dark' }] }` ← **يبدّل الثيم بلا نقر** لأن الوضع الافتراضي `system` (راجع §5).
   - `Page.navigate { url }` → انتظار `Page.loadEventFired` + `await sleep(900)` (رسم + خطوط + صور).
   - `Page.captureScreenshot { format: 'png' }` → base64 → كتابة الملف.
5. الاسم: `{page}_{w}x{h}_{theme}.png` داخل `shoots/`.
6. عند الانتهاء: إغلاق Chrome التنظيفي (kill العملية + حذف المجلد المؤقت).

**السقوف/المتغيرات:** `PORT` (8081)، `BROWSER` (Chrome افتراضيًا، وبديل Edge)، `SHOOT_DIR` (افتراضي `C:\Users\ameer\Desktop\shoots`)، `ONLY` (تصفية سريعة لسطح واحد).

### 3.3 مصفوفة اللقطات

**الأسطح (11):**

| `page` | المسار | ملاحظة |
|---|---|---|
| `discover` | `/` | الحالة الافتراضية |
| `search_default` | `/search` | بحث فارغ |
| `search_query` | `/search?q=bag` | نتيجة فعلية |
| `search_no_results` | `/search?q=zzzz` | حالة "لا نتائج" |
| `saved` | `/saved` | شبكة عمودين |
| `assistant` | `/assistant` | محادثة |
| `product_detail` | `/product/demo-prod-1` | معرّف من الكتالوج التجريبي |
| `settings` | `/settings` | Segmented Control |
| `voice` | `/voice` | formSheet (تُلتقط كصفحة على الويب) |
| `feedback` | `/feedback` | formSheet |
| `not_found` | `/not-a-route` | `+not-found` |

**الأحجام (4):** `320×568`، `375×667`، `390×844`، و`1100×900` (عريض).
**الثيمات (2):** `dark` و`light`.
**الإجمالي:** 11 × 4 × 2 = **88 لقطة**.

> ملاحظة: حالات تفاعلية إضافية (لوحة الفلاتر مفتوحة، شرائح محدّدة، حالات Voice الست) **لا** تُلتقط آليًا في هذه الجولة لأنها تتطلب نقرًا/حالة React داخلية؛ تُلتقط فقط الحالات الافتراضية + متغيّرات البحث عبر `q`.

### 3.4 طريقة التشغيل (بعد الموافقة)

```powershell
# 1) خادم الويب (نافذة منفصلة، يبقى قائمًا)
npx expo start --web --port 8081
# 2) بعد أن يرد :8081 → تشغيل الأداة
node scripts/shoot.mjs
```

> `CI=true` (خاصية بيئة الجلسة) يعطّل watch في Metro؛ لا يضرّ جولة لقطات واحدة لأن الخادم يُشغَّل من جديد. إن أردنا جولة بمحتوى محدّث بعد تعديلات البحث: **إعادة تشغيل الخادم أولًا**.

---

## 4. المسار (ب) — إصلاحات تجربة صفحة البحث (قابلة للتنفيذ)

> كل التعديلات في [SearchView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx) فقط. **لا تغيير في `useSearchViewModel.ts`** ولا في أي عقد `*_v1` ولا في `Docs/`، ولا مكتبات جديدة.

### F1 — تقليل فراغ قائمة النتائج

- **الملف:** `SearchView.tsx` — النمط `rowSeparator`.
- **ماذا:** `height: space.lg (24)` → `height: space.md (12)`.
- **لماذا:** 24px بين كل نتيجة يجعل ~5 نتائج تستهلك شاشة كاملة، ويخالف إيقاع قوائم النتائج. 12 يبقي الفصل واضحًا مع كثافة أفضل.
- **كيف:** تعديل قيمة واحدة في `StyleSheet.create`.

### F2 — هدف لمس الشرائح ≥ 44

- **الملف:** `SearchView.tsx` — كل `Pressable` من نوع chip.
- **ماذا:** إضافة `hitSlop={{ top: 4, bottom: 4 }}` (مع الإبقاء على `minHeight: 36` بصريًا).
- **لماذا:** DI §6.3 ينصّ صراحةً على «الارتفاع 36 مع **هامش لمس موسّع إلى 44**» — والمطبّق حاليًا 36 فقط.
- **كيف:** `const chipHitSlop = { top: 4, bottom: 4 } as const;` وتُمرَّر لكل شرائح البحث (التصنيفات + Filters + شرائح اللوحة + الشرائح النشطة الجديدة). المسافة بين الصفوف 8 (= 4+4) فلا تداخل.

### F3 — فصل نمطي الصف (`chipRow` مزدوج الوظيفة)

- **الملف:** `SearchView.tsx`.
- **ماذا:** استبدال `chipRow` بنمطين:
  - `chipStrip`: `{ flexDirection: 'row', gap: touch.gap, paddingEnd: space.lg }` → يُستخدم كـ `contentContainerStyle` لشريط التصنيفات (التمرير الأفقي).
  - `chipWrap`: `{ flexDirection: 'row', flexWrap: 'wrap', gap: touch.gap }` → يُستخدم لصفوف لوحة الفلاتر.
- **لماذا:** الوضوح، وتفادي `flexWrap` بلا معنى داخل ScrollView أفقي.
- **كيف:** تعديل 3 مواضع استخدام + الأنماط.

### F4 — إظهار الفلاتر المتقدمة النشطة (قابلة للإزالة)

- **الملف:** `SearchView.tsx`.
- **ماذا:** صف جديد أسفل شريط التصنيفات يظهر فقط عند `advancedFilterCount > 0`، يعرض شريحة لكل فلتر مُطبّق مع زر ✕ يزيله وحده:
  - `In stock` → `onToggleAvailable()`
  - `opt.label` (السعر) → `onSelectPriceFilter('all')`
  - `merchant` → `onSelectMerchant(null)`
- **نمط الشريحة النشطة:** `surface2` + حد `borderStrong` + ✕ بـ `textBody` — **لا `accentFill`** للحفاظ على قاعدة «Lime واحد لكل شاشة» (إشارة Lime تبقى محصورة في الـ CTA/الفلتر النشط المحدّد وفق DI §6.3). تُضاف `accessibilityLabel` لكل ✕ (`Remove <filter> filter`).
- **لماذا:** عند إغلاق اللوحة لا يرى المستخدم إلا رقمًا؛ الصف يعطي شفافية وإزالة بخطوة واحدة (Baymard).
- **كيف:** bloc JSX صغير داخل `header` بعد شريط التصنيفات، مع `chipHitSlop` من F2.

### F5 — تحرير المساحة عند فتح الفلاتر/الكيبورد

- **الملف:** `SearchView.tsx`.
- **ماذا:** نقل **لوحة الفلاتر (`filterPanel`) + عدّاد النتائج** من `header` إلى مكوّن `ListHeaderComponent` مُذكَّر (`SearchListHeader`) بالترتيب: `filterPanel → resultsCount`. يبقى **مثبّتًا أعلى القائمة**: العنوان + شريط البحث + شريط التصنيفات + صف الفلاتر النشطة.
- **لماذا:** الرأس الحالي ثابت بالكامل؛ عند فتح اللوحة (~200px) مع الكيبورد يتبقّى ارتفاع ضيق جدًا للنتائج. بتمرير اللوحة تتحرّر المساحة، ويظل شريط البحث مثبّتًا (تفادي فقدان التركيز — القيد المحفوظ: **لا `TextInput` داخل `ListHeaderComponent`**).
- **كيف:**
  - تمرير القيم كـ props: `filtersOpen`، `advancedFilterCount`، `onlyAvailable`، `priceFilter`، `selectedMerchant`، `categories` غير لازمة، `merchants`، + معالجات `onToggleAvailable`/`onSelectPriceFilter`/`onSelectMerchant`/`results.length`.
  - تعريف المكوّن خارج `SearchView` بـ `memo` (لتفادي إعادة التركيب في كل ضغطة مفتاح).
  - `ListHeaderComponent={<SearchListHeader ... />}` (عنصر مُذكَّر، لا دالة inline).
- **المقايضة المُعترف بها:** إعادة تركيب الهيدر عند تغيّر البيانات قد تُعيد موضع تمرير شريط التصنيفات — منخفض الأثر (نادرًا ما يُمرَّر أثناء الكتابة)، ومقبول مقابل تحرّر المساحة. يُتحقَّق منه بصريًا في §6.

---

## 5. الافتراضات والقرارات

| القرار | القيمة | السبب |
|---|---|---|
| الأداة | `scripts/shoot.mjs` بـ CDP، **بلا حزم جديدة** | Node 24 فيه `WebSocket`/`fetch`؛ تفادي أي تبعية (AGENTS: Ask First قبل الإضافات) |
| بديل المتصفح | Chrome افتراضيًا، Edge كبديل | كلاهما متحقَّق الوجود على الجهاز |
| تبديل الثيم بلا نقر | `Emulation.setEmulatedMedia(prefers-color-scheme)` | الوضع الافتراضي للثيم `system`؛ بروفايل مؤقت = localStorage نظيف |
| تجاوز حد 504px | `Emulation.setDeviceMetricsOverride` | قيد Chrome على ويندوز (درس محفوظ) |
| الأحجام | 320×568 / 375×667 / 390×844 / 1100×900 | يطابق جولات التحقق السابقة + الوضع العريض |
| اسم الملف | `{page}_{w}x{h}_{theme}.png` | منظّم وقابل للفرز (بديل `step_*` غير المنظّم) |
| مجلد الإخراج | `C:\Users\ameer\Desktop\shoots` بعد حذف القديم | قرار المستخدم |
| الإصلاحات | 5 بنود في `SearchView.tsx` فقط | MVP «راحة البحث» بلا توسيع نطاق |
| حد اللمس | 36 بصري + `hitSlop` 4 (→44) | مطابقة DI §6.3 حرفيًا |
| الشرائح النشطة الجديدة | `surface2` لا `accentFill` | قاعدة «Lime واحد لكل شاشة» |
| عدم لمس `TextInput` | يبقى خارج القائمة | درس محفوظ + تعليق الكود |
| عدم تعديل `Docs/` | التقرير في `.trae/documents` | قاعدة AGENTS |

---

## 6. خطوات التحقق (إلزامية)

1. **ساكن:** `npx tsc --noEmit` و`npx expo lint` → كلاهما exit 0.
2. **حذف:** التأكد أن `shoots` صار فارغًا قبل الجولة.
3. **التصوير:** تشغيل `scripts/shoot.mjs` →
   - عدد الملفات = 88، كل ملف بحجم > 5KB وأبعاده تطابق (w×2, h×2 بكسل بسبب `deviceScaleFactor: 2`).
   - فحص عيّنة: `search_default_320x568_dark.png`، `search_query_390x844_light.png`، `discover_1100x900_dark.png`.
4. **بصري (بحث) على 320/375/390 + 1100، فاتح/داكن:**
   - لا فيض أفقي: `document.documentElement.scrollWidth <= window.innerWidth`.
   - فراغ النتائج 12px (F1)، الشرائح قابلة للنقر بلا تداخل (F2)، الصف المزدوج مُفصول (F3).
   - الفلاتر النشطة: فعّل Price + Store + In stock → تظهر 3 شرائح قابلة للإزالة، وإزالة كل واحدة تُحدّث النتائج والعدّاد فورًا (F4).
   - فتح اللوحة على 320×568 + كيبورد → القائمة تحتفظ بارتفاع معقول، وشريط البحث يبقى مثبّتًا، وشريط التصنيفات لا "يطنّ" عند الكتابة (F5).
5. **تدفق:** `/voice` → إرسال `bag under 80` → `/search?q=bag under 80` يملأ الحقل ويصفّي النتائج؛ الرجوع من `/product/[id]` يعود إلى Search.
6. **إمكانية الوصول:** كل شرائح لها `accessibilityState.selected`/`expanded`، وأزرار ✕ لها `accessibilityLabel`، وكل حالة حالة لا تُنقل باللون وحده (توجد ✓).

---

## 7. المخاطر ومعالجتها

| المخاطرة | المعالجة |
|---|---|
| Chrome لا يتصل بـ CDP داخل بيئة الجلسة | fallback إلى Edge بنفس البروتوكول (`BROWSER=edge`) |
| المسارات المباشرة `/voice` و`/feedback` تختلف على الويب | التقاطها كصفحات كاملة (مقبول)؛ الأولوية للأسطح الأساسية |
| إعادة تركيب هيدر FlashList تُعيد موضع تمرير التصنيفات | الأثر منخفض ومقبول؛ يُتحقَّق بصريًا في §6.4 |
| ضيق الوقت عند 88 لقطة | متغيّر `ONLY` لتصوير سطح واحد أثناء التطوير، ثم جولة كاملة |
| تغييرات البحث لا تظهر في اللقطات | إعادة تشغيل خادم الويب (CI=true يعطّل watch) |

---

## 8. ترتيب التنفيذ المقترح

1. **حذف** محتوى `shoots` القديم.
2. **كتابة** `scripts/shoot.mjs` + `.gitignore`-logical (المجلد خارج المستودع أصلًا).
3. **تشغيل** خادم الويب + الأداة → جولة كاملة (88 لقطة).
4. **تنفيذ إصلاحات البحث** F1→F5 في `SearchView.tsx`.
5. **التحقق الساكن** (`tsc` + `lint`) ثم **إعادة التشغيل + جولة لقطات** نهائية للبحث على 4 أحجام × ثيمين.
