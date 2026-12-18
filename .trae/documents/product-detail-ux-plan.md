# خطة تحسين صفحة تفاصيل المنتج — UI/UX + الإيقاع البصري

**النطاق:** صفحة تفاصيل المنتج (`/product/[id]`) + توحيد الإيقاع والمسافات مع بقية الشاشات.
**المراجع:** `Docs/Serendy_Design_Identity_EN_v1_0.md` (DI)، `Docs/Serendy_MVP_Product_Blueprint_AR_v1.3.md` (MB)، `AGENTS.md`، ولقطات `C:\Users\ameer\Desktop\shoots`.
**الحالة:** ✅ مُنفَّذة في الكود (تحديث 2026-12-19). الجداول أدناه («فجوات مرصودة») تصف ما قبل التنفيذ وتُحفظ كسجل للخطة؛ **الكود هو مرجع الحالة الفعلية**.

---

## 1. الملخص

صفحة التفاصيل تعمل وظيفيًا وتطبّق معظم `DI §11.2`، لكنها **لم تمرّ بجولة التطوير البصري** التي مرّت بها شاشة Discover. الفجوة الأساسية أن إيقاعها الرأسي «مسطّح» (كل العناصر على مسافة 4px) وأن هامشها الجانبي (16) لا يشارك نفس مصدر الحقيقة مع Discover، مع 3 مخالفات صريحة لملف الهوية (`DI §6.3` شرائح، `DI §8.2` الصدق في البيانات، `DI §7.6` الاهتزاز).

الخطة تعالج ذلك عبر: مصدر واحد للهامش الجانبي متجاوب (16 جوال / 24 عريض)، إيقاع رأسي هرمي (تجميع بالتقارب)، إصلاح الصدق في عرض السعر، إعادة ترتيب تسويقي للعمود العريض، وضبط ارتفاع الصورة الرئيسية ليبقى الاسم والسعر فوق الطية.

---

## 2. تحليل الوضع الحالي

### 2.1 الأدلة البصرية (قبل / بعد)

| اللقطة | الحالة | الملاحظة |
|---|---|---|
| `step_8.png` | Discover — **قبل** | الكرت بلا مساحة جانبية كافية، وأزرار Lime متعددة تتنافس (`Next` + `Visit store`) |
| `step_21.png` | Discover — **بعد** | الكرت يتنفس، إشارة Lime واحدة، تطبيق قاعدة عكس الوضع الفاتح (زر أسود بنص Lime) |
| `step_16.png` | تفاصيل المنتج — **قبل** | `‹` و`♥` أعلى، صورة يسار، وعمود تفاصيل يمين. **الفراغ السفلي كبير** والتفاصيل مكدّسة أعلى. السعر `79,00 €` يسار و`In stock` ملتصقة بالحافة اليمنى (توتر بصري)، والمسافات الرأسية مضغوطة |

**لماذا يستحق التطور؟** لأن Discover حصل على جولة «المساحة والإيقاع» بينما صفحة التفاصيل — وهي شاشة **قرار الشراء** — بقيت على إيقاع مسطّح وهامش غير موحّد. المنتج الذي يمنح المستخدم تنفّسًا في التصفح ثم يضغطه في صفحة القرار يفقد الثقة في اللحظة الحرجة.

### 2.2 فجوات مرصودة في الكود

> **تحديث التنفيذ (2026-12-19):** الفجوات #1–#9 أدناه عُولجت جميعها في الكود (انظر §4): `useContentGutter()` أُضيف، `light.surface1='#F1F4F8'`، `haptic.select()` مُفعَّل، والإيقاع/صف السعر/حالة `unknown`/شريحة الخيار/التخطيط العريض نُفِّذت في [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx). يُحفظ الجدول كسجل للوضع قبل التنفيذ.

| # | الموقع | المشكلة | المرجع |
|---|---|---|---|
| 1 | [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx#L340-L347) | الهامش الجانبي `space.lg (16)` بينما Discover يستخدم `space.xl (24)` — لا مصدر حقيقة واحد | DI §5 |
| 2 | [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx#L408-L422) | `metaBlock.gap = space.xs (4)` لكل العناصر: العلامة/الاسم/السعر/التاريخ — **لا هرمية**، الإيقاع مسطّح | DI §5 |
| 3 | [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx#L417-L422) | `priceRow` بـ `justifyContent: 'space-between'` يرمي شارة التوفر إلى الحافة البعيدة ⇒ فراغ ميت بين السعر والتوفر | لقطة `step_16` |
| 4 | [AvailabilityBadge.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/components/AvailabilityBadge.tsx#L18-L31) | حالة `unknown` تُعرض كـ **شارة (pill)** بينما الهوية تطلب النص **بلا شارة** | DI §8.2 `[Not verified]` |
| 5 | [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx#L451-L460) | `variantChip` بلا أيقونة صح عند التحديد ⇒ **الحالة باللون فقط** (ممنوع) | DI §6.3، DI §9 |
| 6 | [useProductDetailViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/viewmodel/useProductDetailViewModel.ts#L156-L172) | تحديد خيار لا يُطلق اهتزازًا (`haptic.select()`) | DI §7.6 |
| 7 | [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx#L11) | `HERO_MAX_HEIGHT = 420` ثابت بلا وعي بارتفاع الشاشة ⇒ على شاشات صغيرة تبتلع الصورة الشاشة ويغيب الاسم/السعر | MB §5.3، لقطة `step_16` |
| 8 | [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx#L173-L215) | في الوضع العريض: `Similar items` وCTA داخل العمود ⇒ ذيل فراغ طويل أسفل الصفحة | لقطة `step_16` |
| 9 | [tokens.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/tokens.ts#L37) | `light.surface1 = '#F0F4F8'` بينما الهوية تعتمد `#F1F4F8` (انحراف موثّق) | DI §3 (سطر 122)، سجل المراجعة (سطر 868) |

### 2.3 مساحات صحيحة (لا تُلمس)
- الأزرار العلوية `touch.min (48)` دائرة كاملة، وفاصل `hairline` فوق الفوتر اللاصق، وإفصاح Affiliate كنص Caption قرب الزر، وأيقونة الخروج `↗` على زر المتجر — كلها مطابقة لـ `DI §5/§8.3/§11.2`.
- `ProductVisual` يتعامل مع فشل الصورة بأيقونة (لا تكرار للاسم) `DI §6.7`، والحالات الأربع موجودة (Loading غير مطلوب لأن الكتالوج التجريبي متزامن، Empty/Error/Image-failed/Unavailable موجودة).

---

## 3. قرارات المستخدم (جولة التوضيح)

| القرار | الاختيار |
|---|---|
| النطاق | صفحة التفاصيل + **توحيد الإيقاع/المسافات** مع بقية الشاشات |
| الهامش الجانبي | **متدرّج: 16 على الجوال / 24 على الشاشة العريضة** |
| التخطيط العريض | **إعادة ترتيب تسويقي للأعمدة** (CTA داخل المحتوى، تقليل الفراغ السفلي) |

---

## 4. التغييرات المقترحة

### 4.1 `src/lib/layout.ts` — مصدر واحد للهامش الجانبي

**ماذا:** إضافة `useContentGutter()` بجانب `useIsWideWeb()`.
**لماذا:** إنهاء التباين بين 16 (تفاصيل) و24 (Discover) عبر قاعدة واحدة معلنة بدلًا من أرقام مبثوثة في الملفات.
**كيف:**

```ts
import { space } from '@/theme/tokens';

/**
 * Content side gutter: 16 on phones (DI 5, Screen side margin),
 * 24 on wide web so long lines and the two-column layout can breathe.
 */
export function useContentGutter(): number {
  return useIsWideWeb() ? space.xl : space.lg;
}
```

> الاستيراد من `@/theme/tokens` مباشرة (لا من البرميل `@/theme`) لتجنّب سحب `ThemeProvider` داخل وحدة تخطيط منخفضة المستوى. لا دورة استيراد: `tokens.ts` لا يستورد شيئًا من `src/lib`.

### 4.2 `src/theme/tokens.ts` — إزالة انحراف موثّق

**ماذا:** `light.surface1` من `'#F0F4F8'` إلى `'#F1F4F8'`.
**لماذا:** الكود يخالف ملف الهوية، والهوية صرّحت بأن القيمة الصحيحة `#F1F4F8` (فرق تقريب). إزالة الانحراف الآن أرخص من تتبعه لاحقًا. الفرق غير محسوس بصريًا (طبقة `surface1` في الوضع الفاتح فقط).

### 4.3 `src/features/product/viewmodel/useProductDetailViewModel.ts` — اهتزاز تحديد الخيار

**ماذا:** إطلاق `haptic.select()` عند تغيّر الخيار فعلًا.
**لماذا:** `DI §7.6` و`DI §7.6 table` ينصّان على اهتزاز عند **Chip selection**. حاليًا لا يوجد أي反馈 لمسي.
**كيف:**

```ts
const onSelectVariant = useCallback(
  (variantId: string) => {
    if (selectedVariantId === variantId) return; // لا اهتزاز على تكرار نفس الاختيار (DI 7.6: ليس على كل لمسة)
    void haptic.select();
    setSelectedVariantId(variantId);
  },
  [selectedVariantId],
);
```
لا تغيير في شكل `ProductDetailViewModel` المصدَّر (نفس التوقيع).

### 4.4 `src/features/product/view/ProductDetailView.tsx` — التغيير المحوري

#### (أ) اعتماد الهامش المتجاوب
```ts
const gutter = useContentGutter();
```
يُطبَّق على `header` و`scrollContent` و`footer` (تُزال `paddingHorizontal` من الأنماط الثابتة وتُمرَّر inline)، ويُستخدم في حساب العرض أدناه.

#### (ب) رياضيات العرض + ارتفاع الصورة الرئيسية
**لماذا:** ارتفاع ثابت 420 لا يعرف شيئًا عن الشاشة. القاعدة التسويقية: **الصورة الرئيسية يجب ألّا تأكل أكثر من نصف الشاشة الأولى**، حتى يرى المستخدم اسم المنتج وسعره فورًا — وهذا يقلّل الاحتكاك ويرفع الثقة ويجعل التمرير قرارًا لا اضطرارًا.

```ts
const FRAME_MAX = 640;
const FRAME_MAX_WIDE = 1040;
const HERO_VIEWPORT_RATIO = 0.5; // حد أقصى: نصف الشاشة على الجوال
const HERO_MIN_HEIGHT = 240;

const { width, height } = useWindowDimensions();
const frameWidth = wide ? Math.min(FRAME_MAX_WIDE, width) : Math.min(FRAME_MAX, width);
const innerWidth = Math.max(0, frameWidth - gutter * 2);
const heroWidth = wide ? Math.max(0, (innerWidth - space.xl) / 2) : innerWidth;
const heroHeight = wide
  ? Math.round(Math.min(heroWidth * (5 / 4), 640)) // عموديًا 4:5 كاملة داخل العمود
  : Math.max(
      HERO_MIN_HEIGHT,
      Math.min(Math.round(height * HERO_VIEWPORT_RATIO), Math.round(heroWidth * (5 / 4))),
    );
```
تُزال `HERO_MAX_HEIGHT` والـ `contentWidth` القديم. `heroWidth` يُمرَّر أيضًا إلى `ProductVisual` كعرض ثابت (يمنع أي قفزة تخطيط `DI §8.1`).

#### (ج) الإيقاع الرأسي الهرمي (جوهر «المسافات لها طابع نفسي»)
**ماذا:** تقسيم `metaBlock` إلى وحدتين بمسافة `space.md (12)` بينهما بدل 4 المسطّحة.

```tsx
<View style={styles.metaBlock}>            {/* gap: space.md  — فاصل بين وحدتين مختلفتين */}
  <View style={styles.identityBlock}>      {/* gap: space.xs  — العلامة والاسم وحدة واحدة */}
    <Text brand /> <Text title />
  </View>
  <View style={styles.commerceBlock}>      {/* gap: space.xs  — السعر والتوفر وحدة واحدة */}
    <View style={styles.priceRow}>…</View>
    <Text freshness />
  </View>
</View>
```
**المنطق النفسي (مبدأ التقارب / Proximity):** العين تجمّع ما هو قريب وتفصل ما هو بعيد. الإيقاع المسطّح 4px على كل شيء يجعل الكتلة تبدو «متلاصقة وضاغطة»؛ المسافة 12 بين وحدتين مختلفتين + 4 داخل الوحدة تعطي انطباعًا بالسكينة والتنظيم دون إضافة أي بكسل زائد فعليًا.

#### (د) صف السعر والتوفر
```ts
priceRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' },
```
**لماذا:** حذف `space-between` (السبب المباشر للتوتر البصري في `step_16`) وجعل الشارة **ملاصقة للسعر** لتُقرأ كجملة واحدة: «79 € · متوفر». `flexWrap` يحمي من الأسعار الطويلة والترجمة العربية.

#### (هـ) الصدق في البيانات — حالة `unknown` (`DI §8.2`)
**ماذا:** عند `availability.status === 'unknown'` لا تُعرض الشارة، بل النص فقط بخط Caption باهت (والسعر أصلاً `textMuted`).
```tsx
{item.availability.status === 'unknown' ? (
  <Text style={[styles.caption, { color: theme.textMuted }]}>Price may vary at the store</Text>
) : (
  <AvailabilityBadge status={item.availability.status} />
)}
```
**لا يُعدَّل** `AvailabilityBadge.tsx` نفسه (يُستخدم على بطاقة Discover فوق الصورة حيث الحاجة إلى خلفية للتباين) — التعديل محصور في صفحة التفاصيل.

#### (و) شريحة الخيار: هدف لمس مُعلن + إشارة غير لونية (`DI §6.3`، `DI §9`)
- `minHeight` من `40` إلى **`44`** مع `hitSlop={{ top: 2, bottom: 2 }}` ⇒ **48dp فعّالة** (يوفّي `DI §5` و`AGENTS.md` «48 dp / 44 pt»). نفضّل هدفًا مرئيًا ≥44 على هدف 36 بهوامش غير مرئية (أصدق وأسهل على المستخدم).
- `variantRow`: `gap: touch.gap (8)` + `rowGap: space.md (12)` لتجنّب تراكب مناطق اللمس عند الالتفاف.
- **عند التحديد تُضاف أيقونة صح** داخل الشريحة:
```tsx
{selected ? (
  <SymbolView name={{ ios: 'checkmark', android: 'check', web: 'check' }} size={14} tintColor={theme.onAccentFill} />
) : null}
```
**لماذا:** `DI §6.3` «Selected: accentFill … **and a check icon**» و`DI §9` يمنع الاعتماد على اللون وحده لتوصيل الحالة.

#### (ز) الوضع العريض — إعادة ترتيب تسويقي
**ماذا:** إخراج قسم «Similar items» من العمود الأيمن إلى **شريط بعرض الصفحة تحت العمودين**، وإنهاء العمود الأيمن بـ**لوحة شراء** واضحة.

ترتيب العمود الأيمن (عريض): العلامة → الاسم → السعر+التوفر → تاريخ التحقق → تنبيه السوق → الخيارات → الوصف → **لوحة الشراء**.
الترتيب الجوال **يبقى كما هو** (`DI §11.2`): … → الوصف → Similar items → الإفصاح → CTA اللاصق.

```tsx
const similarSection = similarItems.length > 0 ? ( /* نفس محتوى القسم الحالي */ ) : null;

const details = (
  <>
    {/* الهوية + التجارة + التنبيه + الخيارات + الوصف */}
    {wide ? null : similarSection}
    {wide ? purchasePanel : disclosureCaption}
  </>
);
```
و`purchasePanel` (عريض فقط):
```tsx
const purchasePanel = (
  <View style={[styles.purchasePanel, { backgroundColor: theme.surface1 }]}>
    {disclosureCaption}
    {partnerError ? <Text style={[styles.errorText, { color: theme.danger }]}>{partnerError}</Text> : null}
    {visitButton}
  </View>
);
```
```ts
purchasePanel: { borderRadius: radius.card, padding: space.lg, gap: space.md },
similarCardWide: { width: 176 },   // يُدمج مع similarCard (144 على الجوال) داخل الشريط العريض
```

**لماذا (زاوية التسويق + UX):**
1. **إنهاء الفراغ السفلي** في `step_16`: العمودان يصبحان متقاربَي الارتفاع، وشريط «Similar items» بعرض الصفحة يملأ الأسفل بمحتوى نافع بدل بياض.
2. **لوحة الشراء**: تجميع (الإفصاح + الخطأ + الزر) في كتلة واحدة بلون `surface1` يجعل نقطة التحويل واضحة ومقصودة، ويُبقي الإفصاح ملاصقًا للزر (`DI §8.3`).
3. **Similar items كشريط عريض** يمنح مساحة أكبر وبطاقات أوسع (176) ⇒ منتجات أكثر مرئية = مسار تصفّح متصل بدل «طريق مسدود».

#### (ح) شبكة الإطارات النهائية
```tsx
<ScrollView contentContainerStyle={[styles.scrollContent, { paddingHorizontal: gutter }, wide && styles.scrollWide]}>
  <View style={wide ? styles.split : styles.stackBody}>
    <View style={[styles.galleryBox, isUnavailable && styles.dimmedVisual, wide && styles.splitMedia]}>
      {galleryNode}
    </View>
    <View style={wide ? styles.splitBody : styles.stackBody}>{details}</View>
  </View>
  {wide ? similarSection : null}
</ScrollView>
```

#### (ط) تحسينات صغيرة مرتبطة
- `similarCard`: من `140` إلى `144` (الجوال) و`176` (العريض) — بطاقات مشابهة أقلّ ضيقًا.
- `footer`: `gap` من `space.xs` إلى `space.sm` (فاصل مرئي بين رسالة الخطأ والزر).
- `header`: `paddingVertical` من `space.sm` إلى `space.xs` — تقريب الصورة الرئيسية من الأعلى (≈8px أقل قبل الصورة) فيزيد حضور المنتج.
- نقطة المعرض النشطة: تُمتد (`width: active ? 20 : 8`) مع `accessibilityState={{ selected: active }}` — إشارة شكلية لا لونية (`DI §9`).

---

## 5. الافتراضات والقرارات

| # | القرار | السبب / قابلية التراجع |
|---|---|---|
| 1 | **Discover لا يُلمَس**: `FEED_GUTTER` يبقى `space.xl (24)` على الجوال | هامش «مرحلة السحب» في Discover ليس هامش قراءة، بل جهاز إيحاء بالسحب — وتضييقه إلى 16 يعيد المشكلة التي شكوت منها سابقًا («مافي مساحة … يتنفس الكرت»). القاعدة الموحّدة (16/24) تخصّ **أسطح المحتوى** (تفاصيل، وأي شاشة قراءة لاحقًا). استثناء معلن، وتغييره سطر واحد إن أردت. |
| 2 | الهامش = 16 على الجوال رغم أن Discover على 24 | `DI §5` ينصّ حرفيًا: «Screen side margin = 16». الجوال للتفاصيل = إحساس بالامتلاء والتركيز. |
| 3 | شريحة الخيار 44 مرئيًا وليس 36 كما في `DI §6.3` | `DI §6.3` يخص شرائح الفلاتر؛ 44 مرئية تتفق مع `DI §5` و`DI §9` و`AGENTS.md` أفضل من 36 + منطقة لمس غير مرئية. |
| 4 | لا نضيف Skeleton/Loading | الكتالوج التجريبي متزامن (`useDemoCatalog`)، ولا مسار تحميل فعلي — إضافته كود ميت. |
| 5 | لا نعدّل `AvailabilityBadge.tsx` المشترك | يُستخدم على بطاقة Discover فوق الصورة حيث الخلفية ضرورية للتباين؛ التعديل محصور في صفحة التفاصيل. |
| 6 | لا تعديل على `Docs/**` | `AGENTS.md` يمنع ذلك إلا بطلب صريح؛ إصلاح `surface1` جعل **الكود** يتبع الهوية لا العكس. |
| 7 | الاستيراد من `@/theme/tokens` في `layout.ts` | تجنّب سحب مزوّد الثيم داخل وحدة تخطيط؛ لا دورة استيراد. |

**مؤجَّل (خارج هذه الجولة، مقصود):**
- **معرض صور قابل للسحب أفقيًا:** كل منتجات الكتالوج التجريبي لها `gallery_urls: []` ([demoCatalog.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/catalog/model/demoCatalog.ts#L24)) ⇒ `gallery.length === 1` دائمًا، فالسحب **لا يمكن التحقق منه** الآن. يُنفَّذ عند توفّر بيانات بمعرض متعدد (مع `1/5` كما في `DI §11.2`).
- **انتقال لون شريحة الخيار على 150ms (`DI §7` جدول الحركة):** يُؤجَّل لأن تحريك خلفية الشريحة وحده يخلق لحظة يُصبح فيها النص الأسود على خلفية داكنة غير مقروء (150ms)، وتحريك لون النص معه يستدعي نمط worklet أعقد. الإشارة الحالية (أيقونة صح + اهتزاز) كافية وصحيحة.
- **Snackbar/Undo للحفظ:** الحفظ في صفحة التفاصيل له اهتزاز فوري من المتجر؛ وإضافة Undo توسيع لنطاق غير مطلوب.

---

## 6. خطوات التحقق

1. **التحقق الساكن** (بيئة PowerShell — `npx`/`node` خارج PATH):
   ```powershell
   & "C:\Program Files\nodejs\node.exe" ".\node_modules\eslint\bin\eslint.js" "src"
   & "C:\Program Files\nodejs\node.exe" ".\node_modules\typescript\bin\tsc" --noEmit
   ```
   المتوقّع: `exit 0` للاثنين.
2. **التحقق البصري — جوال:** `npx expo start` ثم فتح `/product/<id>`:
   - الصورة الرئيسية ≤ نصف ارتفاع الشاشة، والاسم والسعر ظاهران بلا تمرير.
   - مسافة العلامة/الاسم = 4، وبين وحدة الهوية ووحدة السعر = 12.
   - الشارة ملتصقة بالسعر (لا فراغ)، وشريحة الخيار المحدّدة تحمل أيقونة صح.
   - لوحة المفاتيح/التمرير سليمة، والفوتر اللاصق فوق مؤشر الصفحة.
3. **التحقق البصري — عرض عريض (web ≥ 768px):** `npx expo start --web` ثم تكبير النافذة:
   - الهامش الجانبي = 24، والعمودان متقاربا الارتفاع، وشريط Similar items بعرض الصفحة أسفلهما.
   - لوحة الشراء `surface1` في نهاية العمود الأيمن مع الإفصاح مباشرة فوق الزر.
4. **الوضعان الفاتح والداكن** + **تكبير النص 200%** (`DI §9`) للتأكد من عدم انكسار التخطيط.
5. **RTL/العربية:** لا خصائص `left/right` جديدة (كل الإضافات بـ `start/end` أو خصائص منطقية).

---

## 7. ترتيب التنفيذ

1. `src/lib/layout.ts` — `useContentGutter()`.
2. `src/theme/tokens.ts` — `surface1` الفاتح.
3. `useProductDetailViewModel.ts` — `haptic.select()`.
4. `ProductDetailView.tsx` — الهامش ← رياضيات العرض ← الإيقاع ← صف السعر ← حالة `unknown` ← شريحة الخيار ← التخطيط العريض ← اللمسات الصغيرة.
5. تشغيل lint + tsc، ثم التحقق البصري (جوال + عريض).
