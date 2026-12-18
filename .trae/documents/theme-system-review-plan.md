# خطة: مراجعة نظام الثيم وتوحيد الحركة + تحديث AGENTS.md

النطاق المُتفق عليه عبر الأسئلة:
1. **تحقق + تنظيف + إصلاحات سلوكية** (يشمل حفظ اختيار الثيم بين الجلسات).
2. **تعديل AGENTS.md فعليًا** ليعكس الواقع.
3. تخزين الثيم عبر **`@react-native-async-storage/async-storage`** (مكتبة جديدة → إجراء Ask First).
4. توحيد الاهتزاز: **`motion.ts` مصدر وحيد** (وفق DI سطر 737 + جدول 7.6)، وحذف `src/lib/haptics.ts`.

مراجع الحقيقة: `Docs/Serendy_Design_Identity_AR_v1_0.md` (7.3–7.6، 12)، ووثائق Reanimated/RNGH الرسمية عبر الأنواع المثبّتة (`reanimated@4.7.1`، `gesture-handler@3.3.0`، `worklets@0.13.3`)، و`AGENTS.md`.

> **حالة التنفيذ:** ✅ الفجوات الخمس **مُنفَّذة** في الكود (تحديث 2026-12-19): حُذف `src/lib/haptics.ts` وتوحّد الاهتزاز في `haptic` (`src/theme/motion.ts`)، وصار اختيار الثيم محفوظًا عبر `AsyncStorage`، و`ProductVisual` يستخدم `motion.placeholderFade.duration`، و`useMotion()` مستخدم في Discover، و`AGENTS.md` يذكر `motion.ts` وسياسة الحركة/الاهتزاز. يحمل §2 أدناه الحكم المُحدَّث، وتُحفظ بقية الأقسام كسجل للخطة.

---

## 1. الملخص

نظام الثيم **سليم بنيويًا**: لا HEX خارج `tokens.ts`، و`useColorScheme` محصور في `ThemeProvider`، و`dark-first` + مزامنة Navigation/SystemUI/StatusBar صحيحة، و`Lime` منضبط. لكن التدقيق كشف **خمس فجوات**: (1) وحدتا اهتزاز متباعدتان إحداهما تخالف جدول DI 7.6، (2) اختيار الثيم لا يُحفظ، (3) `ProductVisual` يكتب مدة 200 يدويًا بينما توكن `motion.placeholderFade` موجود لنفس الغرض، (4) `useMotion()` المعرّف في DI 7.5 غير مُستخدم، (5) `AGENTS.md` لا يذكر `motion.ts` ولا سياسة الحركة/الاهتزاز. الخطة تعالج الخمسة مع تحديث `AGENTS.md` — **وقد نُفِّذت جميعها** (انظر الحكم المُحدَّث في §2).

---

## 2. نتائج التدقيق (الوضع قبل التنفيذ، مع الحكم المُحدَّث)

| # | النتيجة | الدليل | الحكم |
|---|---|---|---|
| 1 | لا HEX خارج `tokens.ts` | grep على `src`: كل `#RRGGBB` داخل [tokens.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/tokens.ts) فقط (+ تعليقات) | ✅ سليم |
| 2 | `useColorScheme` محصور في المزوّد | [ThemeProvider.tsx#L41](file:///c:/Users/ameer/Desktop/Serendy/src/theme/ThemeProvider.tsx#L41) فقط | ✅ سليم |
| 3 | حلّ الثيم dark-first + مزامنة Navigation/SystemUI/StatusBar | [ThemeProvider.tsx#L44-L62](file:///c:/Users/ameer/Desktop/Serendy/src/theme/ThemeProvider.tsx#L44-L62)، [_layout.tsx#L60-L88](file:///c:/Users/ameer/Desktop/Serendy/src/app/_layout.tsx#L60-L88) | ✅ سليم |
| 4 | Лиме منضبط + خصائص logical | [SerendyTabButton.tsx#L42-L44](file:///c:/Users/ameer/Desktop/Serendy/src/components/navigation/SerendyTabButton.tsx#L42-L44)، `start`/`end` في الأزرار | ✅ سليم |
| 5 | `motion.ts` مطابق لجدول DI 7.4 (press/select/small/enter/exit/sheet/screen/placeholderFade) | [motion.ts#L63-L72](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts#L63-L72) | ✅ مطابق |
| 6 | ~~وحدتا اهتزاز~~ **مُصلَح**: حُذف `lib/haptics.ts` وتوحّد الاهتزاز في `haptic` داخل `motion.ts` (مطابق DI 7.6) | [motion.ts#L112-L151](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts#L112-L151) | ✅ مُنفَّذ |
| 7 | **اختيار الثيم محفوظ** في `AsyncStorage` (مفتاح `serendy.theme.mode`) مع بوابة هيدريشن تمنع وميض الثيم | [ThemeProvider.tsx#L32-L113](file:///c:/Users/ameer/Desktop/Serendy/src/theme/ThemeProvider.tsx#L32-L113) | ✅ مُنفَّذ |
| 8 | `ProductVisual` يستخدم توكن الحركة `motion.placeholderFade.duration` بدل الرقم الصريح `200` | [ProductVisual.tsx#L54](file:///c:/Users/ameer/Desktop/Serendy/src/components/ProductVisual.tsx#L54)، [motion.ts#L71](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts#L71) | ✅ مُنفَّذ |
| 9 | `useMotion()` مستخدم في Discover لسياسة Reduce Motion | [DiscoverView.tsx#L194](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L194)، [motion.ts#L100-L104](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts#L100-L104) | ✅ مُنفَّذ |
| 10 | `AGENTS.md` يذكر `motion.ts` وسياسة الحركة/الاهتزاز (DI 7.4–7.6) وحفظ الثيم | [AGENTS.md](file:///c:/Users/ameer/Desktop/Serendy/AGENTS.md) | ✅ مُنفَّذ |
| 11 | توكنات `limeDim`/`focusRing` غير مستخدمة لكنها معرّفة في DI (سطر 132/158/679/681) | [tokens.ts#L27-L29](file:///c:/Users/ameer/Desktop/Serendy/src/theme/tokens.ts#L27-L29) | ✅ محجوزة — تُترك |
| 12 | DI سطر 387 يذكر «مخطط عمل بطاقة Discover في نهاية motion.ts» وهو **غير موجود** | [motion.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts) ينتهي عند سطر 139 | ⚠️ فراغ موثّق (يُعالَج بتوثيق الواقع) |

---

## 3. التغييرات المقترحة

### 3.1 توحيد الاهتزاز في `motion.ts` وحذف `lib/haptics.ts`
**لماذا:** DI 7.6 يعرّف جدول الاهتزاز، وDI (سطر 737) يضع الاهتزاز داخل `motion.ts`. الوحدة `lib/haptics.ts` تخالف الجدول (`Context_Click` بدل `Toggle_On/Off`، و`Warning` بدل `Error`).

**كيف:**
1. في [motion.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts#L112-L138): أضِف حارس ويب داخل كل دالة اهتزاز (نفس سلوك `lib/haptics.ts`) للحفاظ على أمان الويب، لأن `Platform.OS === 'web'` حاليًا يسقط إلى فرع iOS:
   ```ts
   const web = Platform.OS === 'web';
   const safe = (p: Promise<void>) => p.catch(() => {});
   const run = (fn: () => Promise<void>): Promise<void> => (web ? Promise.resolve() : safe(fn()));
   export const haptic = {
     save: (saved: boolean) => run(() => android ? Haptics.performAndroidHapticsAsync(saved ? Haptics.AndroidHaptics.Toggle_On : Haptics.AndroidHaptics.Toggle_Off) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
     select: () => run(() => Haptics.selectionAsync()),
     error: () => run(() => android ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Reject) : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
     record: (starting: boolean) => run(() => android ? Haptics.performAndroidHapticsAsync(starting ? Haptics.AndroidHaptics.Gesture_Start : Haptics.AndroidHaptics.Gesture_End) : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
   };
   ```
   (تبقى القيم مطابقة لجدول DI 7.6 بالحرف.)
2. أعِد توجيه المستهلكين الأربعة من `@/lib/haptics` إلى `haptic` من `@/theme`:

   | الملف | السطر | قبل | بعد |
   |---|---|---|---|
   | [demoCatalogStore.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/catalog/model/demoCatalogStore.tsx#L143) | 143 | `void triggerLightHaptic();` | `void haptic.save(saved);` |
   | [useDiscoverViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/viewmodel/useDiscoverViewModel.ts#L175) | 175 | `void triggerErrorHaptic();` | `void haptic.error();` |
   | [useProductDetailViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/viewmodel/useProductDetailViewModel.ts#L144) | 144 | `void triggerErrorHaptic();` | `void haptic.error();` |
   | [useVoiceViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/viewmodel/useVoiceViewModel.ts#L37) | 37 | `void triggerLightHaptic();` | `void haptic.record(status !== 'recording');` |
   | [useVoiceViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/viewmodel/useVoiceViewModel.ts#L56) | 56 | `void triggerErrorHaptic();` | `void haptic.error();` |

   مع تحديث الاستيرادات إلى `import { haptic } from '@/theme';`.
3. احذف `src/lib/haptics.ts`.

**ملاحظة:** `haptic.save` موجودة و`haptic.select` متاحة لاختيار الـ Chip مستقبلًا؛ لا تُضاف نداءات جديدة خارج DI 7.6.

### 3.2 حفظ اختيار الثيم بين الجلسات
**لماذا:** الاختيار الحالي يضيع عند إعادة التشغيل → إحساس «غير مترابط».

**كيف:**
1. تثبيت التبعية (Ask First): `npx expo install @react-native-async-storage/async-storage` ثم `npx expo-doctor`.
2. في [ThemeProvider.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/theme/ThemeProvider.tsx):
   - ثابت `const THEME_MODE_KEY = 'serendy.theme.mode';` وقائمة قيم صحيحة `['system','dark','light']`.
   - `const [hydrated, setHydrated] = useState(false);`
   - `useEffect` عند التركيب: `AsyncStorage.getItem(key)` → إن كانت القيمة صالحة اضبط `setModeState` → `setHydrated(true)` (مع `.catch` يتجاهل الخطأ ويضبط `hydrated`).
   - في `setMode`: `setModeState(next)` ثم `AsyncStorage.setItem(key, next).catch(()=>{})`.
   - **بوابة الهيدريشن:** لا تُرجع `children` قبل `hydrated` (تُرجع `null`) لمنع وميض ثيم خاطئ، لأن `SplashScreen.hideAsync()` يُستدعى فقط بعد تركيب `RootNavigator` [(_layout.tsx#L40)](file:///c:/Users/ameer/Desktop/Serendy/src/app/_layout.tsx#L40) — فتبقى شاشة البداية الداكنة ظاهرة حتى تجهز القيمة.
3. لا تغيير على `app.json` (`userInterfaceStyle: "automatic"` و`backgroundColor: "#000000"` يبقيان).

### 3.3 تبنّي توكنات الحركة الناقصة
1. [ProductVisual.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/components/ProductVisual.tsx#L54): استبدال `transition={200}` بـ `transition={motion.placeholderFade.duration}` مع `import { motion } from '@/theme';`.
2. [DiscoverView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx#L194): استبدال `useReducedMotion()` المباشرة بـ `const { reduced } = useMotion();` من `@/theme` (يعطي نفس القيمة + يفعّل الـ API المعرّف في DI 7.5)، وإزالة `useReducedMotion` من استيراد reanimated إن لم تُستخدم بعدها.

### 3.4 تحديث `AGENTS.md`
**لماذا:** القسم الحالي يذكر `tokens.ts` + `ThemeProvider.tsx` فقط، ويخلو من سياسة الحركة/الاهتزاز، ما يسمح بانحرافات كالتي كشفها التدقيق.

التعديلات النصية (استبدالات دقيقة):
1. سطر `src/theme/` — استبدال:
   > `**src/theme/:** tokens.ts (palette, spacing, radii, typography, toNavigationTheme) + ThemeProvider.tsx (...)`

   بـ:
   > `**src/theme/:** tokens.ts (palette, spacing, radii, touch targets, typography, scrim, imageChrome, toNavigationTheme) + motion.ts (duration, easing, spring, motion, gesture tokens + haptic + useMotion) + ThemeProvider.tsx (...) synced with React Navigation & expo-system-ui. Motion values and haptics come from here — never re-declare them in screens.`
2. سطر `src/lib/` — إضافة `layout (useIsWideWeb)` إلى القائمة الحالية.
3. بند جديد بعد «Theme tokens only»:
   > `**Motion & haptics (DI 7.4–7.6):** Animate transform/opacity only, on the UI thread via Reanimated, using @/theme motion tokens (duration, easing, spring, motion, gesture) — no hardcoded durations or curves. Respect Reduce Motion: fade only, ≤ 150 ms, no parallax/shimmer/visual shake (use useReducedMotion or useMotion()); leave Reanimated's default ReduceMotion.System in place. Fire haptics only through haptic from @/theme (Save/Unsave, Chip select, Voice start/stop, errors) — never on every tap or swipe, and never as the sole carrier of information (DI 7.6).`
4. في بند «Theme tokens only» — إضافة جملة:
   > `AppThemeProvider is dark-first and persists the user's System/Dark/Light choice (AsyncStorage); use useThemeController().setMode for changes.`

### 3.5 (اختياري — اختياري منفصل) توكنات العتبات المحلية في DiscoverView
تحويل الثوابت الرقمية المحلية (`SWIPE_UP_THRESHOLD=-90`، `SWIPE_DOWN_THRESHOLD=90`، `ENTRY_OFFSET=28`، `HINT_BOB=6`) إلى توكنات `gesture.*`/مثلها في `motion.ts` لتوحيدها مع `dismissVelocity`. **يُنفَّذ فقط إن رغبت**؛ لا يعطّل شيئًا إن تُرك.

---

## 4. الافتراضات والقرارات
- **`@react-native-async-storage/async-storage`**: خيار متوافق مع الجوال والويب (تطبيقنا يستهدف `react-native-web`). تحلّ محل أي خيار غير مثبَّت.
- **الاهتزاز في `motion.ts`**: وفق DI سطر 737 (الاهتزاز ضمن motion.ts) وجدول 7.6؛ `lib/haptics.ts` يُحذف ولا يُستبدل.
- **الوميض**: تُعالَج ببوابة الهيدريشن (render `null` قبل `hydrated`) — لا تُلمس شاشة البداية في `app.json`.
- **`Docs/` للقراءة فقط**: لن نعدّلها. الفراغ في DI سطر 387 (مخطط بطاقة Discover) **لا يُعالج بإضافة كود مُختلق**، بل بتوثيق الواقع في `AGENTS.md`: حركة بطاقة Discover تعيش كـ worklets داخل `DiscoverView.tsx`، و`motion.ts` يحمل الرموز فقط.
- **توكنات `limeDim`/`focusRing`**: محجوزة ومعرّفة في DI → تُترك دون حذف.
- **لا تغيير** في `tokens.ts` (الألوان) ولا في `app.json` ولا في `_layout.tsx`.

## 5. خارج النطاق / مؤجَّل (موثّق فقط)
- لمعان Skeleton (`shimmer` 1.2–1.5s) مذكور في DI 7.4 ولا يوجد توكن/تنفيذ له؛ **مؤجَّل** (لا Skeleton متحرك في MVP).
- بند 3.5 اختياري.

## 6. خطوات التحقق
1. التثبيت: `npx expo install @react-native-async-storage/async-storage` ثم `npx expo-doctor`.
2. `npx expo lint` → صفر أخطاء/تحذيرات جديدة.
3. `npx tsc --noEmit` → exit 0.
4. فحص سكوني: تأكيد عدم بقاء أي استيراد لـ `@/lib/haptics`، وعدم بقاء `useColorScheme` خارج `ThemeProvider`.
5. يدوي: غيّر الثيم في Settings → اقتل التطبيق وأعِد فتحه → يجب أن يبقى الاختيار بلا وميض ثيم.
6. يدوي: تأكد من الاهتزاز على الحفظ (Toggle_On)، الصوت (Gesture_Start/End)، والخطأ (Reject/Error).

> ملاحظة بيئة: `npx`/`git` غير مدرجين في PATH في PowerShell عندنا. شغّل الـ binaries مباشرة، مثال:
> `& "C:\Program Files\nodejs\node.exe" ".\node_modules\typescript\bin\tsc" --noEmit`
> `& "C:\Program Files\nodejs\node.exe" ".\node_modules\eslint\bin\eslint.js" "src"`
> للتثبيت: `& "C:\Program Files\nodejs\npm.cmd" install @react-native-async-storage/async-storage` (أو `npx expo install` عبر مسار `npx.cmd`).

## 7. جدول الملفات المتأثرة

| الملف | نوع التغيير |
|---|---|
| [src/theme/motion.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts) | حارس ويب للاهتزاز (بلا تغيير قيم DI 7.6) |
| [src/lib/haptics.ts](file:///c:/Users/ameer/Desktop/Serendy/src/lib/haptics.ts) | **حذف** |
| [src/features/catalog/model/demoCatalogStore.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/catalog/model/demoCatalogStore.tsx) | `haptic.save(saved)` |
| [src/features/discover/viewmodel/useDiscoverViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/viewmodel/useDiscoverViewModel.ts) | `haptic.error()` |
| [src/features/product/viewmodel/useProductDetailViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/viewmodel/useProductDetailViewModel.ts) | `haptic.error()` |
| [src/features/voice/viewmodel/useVoiceViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/viewmodel/useVoiceViewModel.ts) | `haptic.record(...)` + `haptic.error()` |
| [src/theme/ThemeProvider.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/theme/ThemeProvider.tsx) | استمرار الثيم + بوابة الهيدريشن |
| [src/components/ProductVisual.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/components/ProductVisual.tsx) | `motion.placeholderFade.duration` |
| [src/features/discover/view/DiscoverView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx) | `useMotion()` بدل `useReducedMotion` المباشرة |
| [package.json](file:///c:/Users/ameer/Desktop/Serendy/package.json) | تبعية جديدة: `@react-native-async-storage/async-storage` |
| [AGENTS.md](file:///c:/Users/ameer/Desktop/Serendy/AGENTS.md) | إضافة `motion.ts` + سياسة الحركة/الاهتزاز + حفظ الثيم |
| `src/theme/tokens.ts` / `app.json` / `Docs/*` | **بلا تغيير** |
