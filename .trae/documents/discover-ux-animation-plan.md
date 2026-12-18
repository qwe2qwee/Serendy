# خطة: تطوير صفحة Discover — تجربة المستخدم والحركة

النطاق المُتفق عليه: **صفحة Discover فقط** + نقل رموز الحركة إلى `src/theme` لتكون قابلة للاستيراد.
الإضافات المختارة: **مؤشر موضع هادئ** + **تلميح سحب متحرك**. (بدون نبضة زر الحفظ.)

المرجع الأساسي للحركة: وثائق Reanimated الرسمية (4.x) و Gesture Handler الرسمية (3.x)، متحقّقة أدناه من ملفات الأنواع المثبّتة فعلياً في `node_modules`.

> **حالة التنفيذ:** ✅ مُنفَّذة في الكود (تحديث 2026-12-19). أقسام «الوضع الحالي» و«التغييرات المقترحة» أدناه تصف ما قبل التنفيذ وتُحفظ كسجل للخطة؛ **الكود هو مرجع الحالة الفعلية**. المُنفَّذ فعليًا: نقل `motion.ts` إلى `src/theme` واستيراده، تنفّس أفقي `FEED_GUTTER=space.xl`، انتقال خروج/دخول عبر `motion.exit`/`motion.enter`، ترقية إلى `usePanGesture`، مؤشر موضع `position / totalCount`، تلميح سحب متحرك، `useMotion()` لـ Reduce Motion، و`Image.prefetch` للعنصر التالي داخل [useDiscoverViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/viewmodel/useDiscoverViewModel.ts#L85).

---

## 1. الملخص

صفحة Discover هي "القلب" (DI 11.1، MB 5.1). مراجعة الكود واللقطات تُظهر ثلاث مشاكل جوهرية:

1. **لا تتنفّس أفقيًا**: هامش الشاشة الجانبي `space.lg` = 16 فقط، والبطاقة تملأ العرض بالكامل تقريبًا، والبطاقة وشريط الأزرار يلتصقان بالحافة (اللقطات `step_6.png`, `step_7.png`).
2. **انتقال البطاقة ميت**: عند Next/Previous لا يوجد أنيميشن خروج/دخول — الكود يعيد `translateY.value = 0` فورًا ثم يبدّل المحتوى (`DiscoverView.tsx#L73-L86`)، فيظهر التبديل مفاجئًا وجافًا.
3. **رموز الحركة غير مستخدمة**: ملف رموز الحركة (مدد، منحنيات، نوابض، اهتزاز) كان في مسار غير صحيح `assets/theme/motion.ts` و**لا يُستورد في أي ملف**، والـ Discover كان يستخدم `withSpring(0)` بالافتراضي بلا هوية. *(نُقل لاحقًا إلى `src/theme/motion.ts` وصار مستوردًا عبر `@/theme` — انظر حالة التنفيذ أعلاه.)*

الهدف: موجز اكتشاف **هادئ ومريح نفسيًا** (لا إزعاج)، بانتقالات طبيعية قصيرة مستندة إلى الرموز الرسمية، ومساحة تنفّس واضحة، مع احترام Reduce Motion.

---

## 2. تحليل الوضع الحالي

### 2.1 الملفات المعنية
- [DiscoverView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx) — العرض (كل التعديلات البصرية هنا).
- [useDiscoverViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/viewmodel/useDiscoverViewModel.ts) — يعطي `position` و`totalCount` (كانا **لا يُعرضان** في الواجهة آنذاك؛ يُعرضان الآن كمؤشر موضع).
- [motion.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts) — رموز الحركة؛ نُقلت إلى `src/theme` وصارت مستوردة عبر `@/theme`.
- [index.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/index.ts) — يعيد تصدير رموز الحركة.
- [tokens.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/tokens.ts) — `space` (xs4/sm8/md12/lg16/xl24/xxl32/xxxl48)، `radius.card=24`، `opacity.pressedScale=0.97`.

### 2.2 المشاكل المرصودة (من الكود + اللقطات)
| # | المشكلة | الدليل من الكود |
|---|---|---|
| A | هامش أفقي صغير (16) وبطاقة تملأ العرض | `stage.paddingHorizontal: space.lg` عند [L456](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L452-L458)، و`cardWidth` يُحسب من `stage.width` الكامل (بما فيه الحشو) عند [L95-L98](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L95-L98) |
| B | لا انتقال بين البطاقات | `translateY.value = 0; runOnJS(onNextCard)()` فورًا عند [L73-L86](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L73-L86) |
| C | النابض بالافتراضي لا بالهوية | `withSpring(0)` بلا config عند [L84](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L84) |
| D | إيماءة قديمة (Builder) رغم أن التوصية `usePanGesture` | `Gesture.Pan()` عند [L64](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L64) — الأنواع تُعلن `@deprecated` صراحةً |
| E | إعادة إنشاء كائن الإيماءة في كل render | `panGesture` ليس داخل `useMemo` |
| F | Reduce Motion يُقرأ يدويًا (`AccessibilityInfo`) بدل `useReducedMotion` | [L46-L62](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L46-L62) |
| G | `position`/`totalCount` غير معروضين | [useDiscoverViewModel.ts#L89-L90](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/viewmodel/useDiscoverViewModel.ts#L86-L92) |
| H | لا تحميل مسبق للصور التالية (MB 9.1) | لا يوجد `Image.prefetch` في Discover |

### 2.3 حقائق تقنية متحقّقة من المصادر الرسمية/الأنواع المثبّتة
- التثبيت: `react-native-reanimated@4.7.1`, `react-native-worklets@0.13.3`, `react-native-gesture-handler@3.3.0` (package.json).
- `withSpring` وضعان: فيزيائي `{stiffness,damping,mass}` أو مدّي `{duration,dampingRatio,clamp}`؛ `duration` **إدراكية** (الفعلية ≈ 1.5×)؛ يدعم `velocity` و`overshootClamping` و`reduceMotion` (الافتراضي `ReduceMotion.System`)؛ ودالة callback تستقبل `finished`.
- المدخلات/المخرجات: `usePanGesture` يدعم `activeOffsetY` و`onBegin/onActivate/onUpdate/onDeactivate/onFinalize`، والحدث يوفّر `translationY` و`velocityY` (متحقّق في `PanTypes.d.ts` و`ConfigTypes.d.ts`).
- `useReducedMotion` و`ReduceMotion` مُصدَّران من reanimated 4.7.1 (متحقّق في `index.d.ts`).
- توصية وثائق Reanimated: عرّف بواني الحركة خارج المكوّن أو داخل `useMemo`؛ وحرّك على مسار UI بقيم مشتركة فقط.

---

## 3. التغييرات المقترحة

### 3.1 نقل رموز الحركة إلى `src/theme` (شرط للاستيراد)
- **نقل** `assets/theme/motion.ts` → `src/theme/motion.ts` بنفس المحتوى (لا تغيير منطقي). السبب: المسار `@/theme/*` يُترجم إلى `src/theme/*`؛ وضع ملف TS داخل `assets/` غير صحيح بنيويًا.
- إضافة إعادة تصدير في [src/theme/index.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/index.ts):
  ```ts
  export { bezier, duration, easing, gesture, haptic, motion, spring, useMotion } from '@/theme/motion';
  ```
- تأكيد عدم وجود مستورِد قديم (grep أثبت: لا أحد يستورد الملف) → لا آثار جانبية.
- ملاحظة: `haptic` يُستخدم داخليًا في discover؛ سنستدعي `haptic.save` عند الحفظ بدلًا من الاستدعاء الحالي إن لزم (انظر 3.7).

### 3.2 مساحة التنفّس الأفقية (المشكلة A)
الهدف: هوامش جانبية واضحة وإحساس بـ"إطار" حول البطاقة، دون تصغير مفرط.

- في [DiscoverView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx):
  - تغيير `stage.paddingHorizontal` من `space.lg` (16) إلى **`space.xl` (24)**، وإضافة ثابت:
    ```ts
    const FEED_GUTTER = space.xl; // 24
    ```
  - جعل حساب العرض صريحًا بالنسبة لمساحة المحتوى (بدل `stage.width` الخام):
    ```ts
    const contentWidth = Math.max(0, stage.width - FEED_GUTTER * 2);
    const cardWidth = contentWidth > 0
      ? Math.min(CARD_MAX_WIDTH, contentWidth, availableHeight > 0 ? availableHeight * (4 / 5) : CARD_MAX_WIDTH)
      : undefined;
    ```
  - خفض `CARD_MAX_WIDTH` من `440` إلى **`400`** (على الهواتف العرض محدود بالـ contentWidth أصلًا، والقيمة تكبح التمدّد على الشاشات الكبيرة/الطيّات).
  - زيادة الفاصل الرأسي بين البطاقة والصفوف تحتها من `space.md` (12) إلى **`space.lg` (16)** في `feedContent.gap`.
- الأثر: على هاتف 390pt: عرض المحتوى = 342، العرض الفعلي للبطاقة = 342 (بدل 358 سابقًا) + هوامش 24 من كل جهة → تنفّس واضح. على الويب العريض تبقى البطاقة centrosed بعرض ≤ 400.

> هذا تغيير بصري مقصود يقابل طلبك. القيمة `24` قابلة للضبط من مكان واحد (`FEED_GUTTER`).

### 3.3 انتقال البطاقة السلس + ترقية الإيماءة (المشاكل B, C, D, E)
كل الحركة على مسار UI بقيم مشتركة (لا React state)، والانتقال = **خروج بالاتجاه ثم دخول من الجهة المقابلة**.

- ترقية الإيماءة إلى `usePanGesture` (RNGH 3) مع `useMemo`، وقراءة `canGoPrevious` من قيمة مشتركة لتجنّب closure قديم:
  ```ts
  const canGoPreviousSV = useSharedValue(canGoPrevious);
  useEffect(() => { canGoPreviousSV.value = canGoPrevious; }, [canGoPrevious]);
  ```
- قيم مشتركة: `translateY`، `opacity`، `lock` (حاجز يمنع التمرير المضاعف أثناء الانتقال).
- كائن الإيماءة (داخل `useMemo`، بلا اعتماد على props متغيّرة):
  ```ts
  const pan = usePanGesture({
    activeOffsetY: [-12, 12],
    onUpdate: (e) => {
      if (lock.value) return;
      const up = e.translationY < 0;
      const factor = up ? 0.65 : (canGoPreviousSV.value ? 0.65 : 0.18);
      translateY.value = e.translationY * factor;
      opacity.value = 1 - Math.min(Math.abs(translateY.value) / 600, 0.35);
    },
    onDeactivate: (e) => {
      if (lock.value) return;
      const next = e.translationY < -SWIPE_UP_THRESHOLD || e.velocityY < -800;
      const prev = canGoPreviousSV.value &&
        (e.translationY > SWIPE_DOWN_THRESHOLD || e.velocityY > 800);
      if (next) runNext();
      else if (prev) runPrevious();
      else translateY.value = withSpring(0, { ...spring.settle, velocity: e.velocityY });
    },
  });
  ```
- `runNext` / `runPrevious` (worklets) يفرغان البطاقة بحركة `withTiming` مطابقة للرموز (`motion.exit`: 200ms، emphasizedAccelerate) ثم يناديان دالة JS عبر `scheduleOnRN`:
  ```ts
  const EXIT_DISTANCE = ...; // ارتفاع المسرح + هامش
  const runNext = () => {
    lock.value = true;
    opacity.value = withTiming(0, { duration: motion.exit.duration, easing: motion.exit.easing });
    translateY.value = withTiming(-EXIT_DISTANCE, { duration: motion.exit.duration, easing: motion.exit.easing }, (f) => {
      if (f) scheduleOnRN(onNextCard);
    });
  };
  ```
  (وكذلك `runPrevious` بالاتجاه المعاكس `+EXIT_DISTANCE`.)
- **دخول البطاقة الجديدة**: `useEffect` على `uiState.currentItem.productId`:
  ```ts
  useEffect(() => {
    if (uiState.status !== 'ready') return;
    if (reduced) { // Reduce Motion: تلاشٍ فقط ≤150ms
      opacity.value = withTiming(1, { duration: 150 });
    } else {
      translateY.value = 28;          // من الأسفل قليلًا
      opacity.value = 0;
      translateY.value = withTiming(0, { duration: motion.enter.duration, easing: motion.enter.easing });
      opacity.value = withTiming(1, { duration: motion.enter.duration });
    }
    lock.value = false;
  }, [uiState.status, uiState.status === 'ready' ? uiState.currentItem.productId : null, reduced]);
  ```
- **الأزرار** Next/Previous تستدعي نفس الانتقال للحفاظ على الإحساس نفسه: نضيف في الواجهة مُغلّفين `handleNext`/`handlePrevious` يفحصان `lock` ثم يقودان الـ worklet عبر `runOnUI`/`scheduleOnRN` بسيط، ثم يستدعيان `onNextCard`/`onPreviousCard`. (الـ ViewModel يبقى نقيًا بلا حركة — مطابقة MVVM.)
- **أداء**: `useAnimatedStyle` يستهلك `transform`+`opacity` فقط (خارج layout، تشغيل على UI thread).
- **تحميل مسبق (H / MB 9.1)**: بعد التقدّم، `Image.prefetch` لصورة العنصر التالي (والعنصر السابق عند الرجوع) لتفادي وميض صورة فارغة أثناء الدخول:
  ```ts
  useEffect(() => {
    const next = feedItems?.[index + 1]; // يُمرَّر أو يُشتق من VM
  }, ...);
  ```
  (نُبقي هذا الحد الأدنى: prefetch لعنصر واحد قادم فقط.)

### 3.4 مؤشر الموضع الهادئ (المشكلة G)
- عرض سطر صغير بين البطاقة والأزرار: `{position} / {totalCount}` بلون `textMuted` وحجم `type.caption` مع `fontVariant: ['tabular-nums']` (أرقام غربية متسقة، DI 10.3).
- مصدره: `uiState.position` و`uiState.totalCount` الموجودان أصلًا (لا تغيير في VM).
- إتاحة الوصول: `accessibilityLabel={`Item ${position} of ${totalCount}`}`.
- **بلا شريط تقدّم** عمدًا: الشريط يوحي بضغط "أنهِ القائمة"، بينما رقم هادئ يعطي إحساس تقدّم بلا إزعاج نفسي.
- يُضاف ارتفاعه إلى `reservedBelowCard` ضمن حساب `availableHeight` (24 تقريبًا).

### 3.5 تلميح السحب المتحرك (البطاقة الأولى فقط)
- يظهر فقط عند `uiState.showSwipeHint` (أول بطاقة، مرة واحدة — سلوك قائم).
- تحريك خفيف لمرة واحدة بدل نص ثابت: هزّة لطيفة للبطاقة للأعلى والعودة (`withSequence(withTiming(-10, …), withTiming(0, …))` مرتين)، أو تحريك شيفرون/كف صغير دوريًا بسعة 4–6px ومدة ~1.2s، مع النص الحالي أسفله.
- **Reduce Motion**: يبقى النص ثابتًا بلا حركة (DI 7.5).
- يُنفّذ في `useEffect` مرتبط بـ `showSwipeHint`, مع قيم مشتركة مستقلة (`hintOffset`) كي لا تتعارض مع `translateY` للبطاقة.

### 3.6 احترام Reduce Motion (المشكلة F)
- استبدال مستمع `AccessibilityInfo` اليدوي + حالة `reduceMotion` بـ `useReducedMotion()` من Reanimated (مصدر الحقيقة الرسمي، و`withSpring/withTiming` تحترم `ReduceMotion.System` تلقائيًا).
- عند التفعيل: كل الانتقالات تصبح تلاشيًا ≤ 150ms بلا نقل ولا هزّة ولا نابض (مطابق DI 7.5 و`useMotion().ms`).
- اختياريًا: الاعتماد على `useMotion()` المُصدَّر من `@/theme` للاتساق.

### 3.7 نقاط صغيرة (ضمن النطاق، منخفضة المخاطرة)
- استخدام `haptic` من الرموز بدل استدعاء مباشر عند الحفظ إن أردنا توحيد الصوت اللمسي (سلوك الحفظ الحالي يعمل ويصدر اهتزازًا من `demoCatalogStore`؛ **لا نغيّره** إلا إن طلبت — تفاديًا للنطاق).
- **الحفاظ على أزرار Next/Previous/Save ظاهرة دائمًا** (متطلب WCAG 2.2 SC 2.5.7 وDI 7.2) — لا نحذفها.
- عدم إضافة: صوت، تمرير تلقائي، نوابض مرتدّة طويلة، أو عدّاد يضغط نفسيًا.

---

## 4. الافتراضات والقرارات
- **D1**: النطاق Discover فقط + نقل `motion.ts` إلى `src/theme` (مُتفق عليه).
- **D2**: هامش جانبي `space.xl` (24) و`CARD_MAX_WIDTH = 400` كنقطة بداية قابلة للضبط من مكان واحد.
- **D3**: الانتقال = خروج `withTiming` بالاتجاه (motion.exit) ثم دخول من الجهة المقابلة (motion.enter) — يعطي إحساس "مجموعة بطاقات" دون نابض مرتدّ مزعج.
- **D4**: الإيماءة تُرقّى إلى `usePanGesture` (التوصية الرسمية؛ `Gesture.Pan()` موسوم `@deprecated`). إن ظهر أي عائق توافق، نعود مؤقتًا إلى `Gesture.Pan()` داخل `useMemo` فقط.
- **D5**: مؤشر الموضع رقم هادئ بلا شريط تقدّم.
- **D6**: لا نلمس أي شاشة أخرى (Saved/Search/Assistant/التفاصيل) ولا `app.json` ولا أي ملف في `Docs/`.

## 5. خارج النطاق (ملاحظات فقط)
- تحذير المتصفح `<button> cannot contain a nested...` الظاهر في لقطات Saved/Assistant (`step_12.png`, `step_16.png`) — مشكلة DOM خاص بويب في شاشات خارج Discover.
- الشاشة البيضاء الكاملة في `step_2.png` (وميض إقلاع الويب قبل الهيدرة) — خاص بالويب وليس صفحة Discover.
لا نعالجهما في هذه الخطة، ونذكرهما للعلم.

---

## 6. خطوات التحقق
1. `npx tsc --noEmit` — صفر أخطاء (خصوصًا أنواع `usePanGesture` و`scheduleOnRN`).
2. `npx expo lint` — صفر تحذيرات جديدة (خصوصًا قواعد hooks/deps في `useMemo`/`useEffect`).
3. يدويًا (Development build، لا Expo Go — DI 7.10):
   - التنفّس: وجود هامش جانبي واضح حول البطاقة والأزرار على هاتف ضيّق (≤360pt) وهاتف عريض.
   - الانتقال: Next/Previous (زر + سحب) يعرضان خروجًا ثم دخولًا سلسًا بلا قفزة؛ لا تمرير مضاعف عند النقر السريع (حاجز `lock`).
   - مؤشر الموضع: يظهر `n / N` ويزداد/ينقص صحيحًا عند التنقّل والرجوع.
   - تلميح السحب: يظهر مرة واحدة بهزّة خفيفة، ثم لا يعود بعد أول تفاعل.
   - Reduce Motion مفتعل من إعدادات النظام: كل شيء يصبح تلاشيًا ≤150ms بلا هزّة.
   - الويب العريض (≥768): البطاقة centrosed بهوامش واسعة.
   - RTL (إن فُعّل العرض العربي): التخطيط سليم (مؤشر الموضع والأزرار بخصائص logical — قائمة).
4. أداء: لا قراءة لقيم مشتركة على خيط JS داخل العرض، و`useMemo` للإيماءة، والتحقق من 60fps عند السحب على جهاز حقيقي.

## 7. الملفات المتأثرة (ملخّص)
| الملف | التعديل |
|---|---|
| `assets/theme/motion.ts` → `src/theme/motion.ts` | نقل (لا تغيير منطقي) |
| `src/theme/index.ts` | إعادة تصدير رموز الحركة |
| `src/features/discover/view/DiscoverView.tsx` | الهوامش، الانتقال، `usePanGesture`، مؤشر الموضع، التلميح المتحرك، Reduce Motion، الـ prefetch |
| ViewModel / بقية الشاشات | بلا تغيير |
