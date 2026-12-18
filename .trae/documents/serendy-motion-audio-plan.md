# خطة: نظام الحركة (Motion) والصوت (Audio) عبر Serendy

النطاق (بعد حسم أسئلة التوضيح): **كل الشاشات التفاعلية** للحركة، و**مؤثرات صوتية + البحث الصوتي (Voice)** للصوت.
المرجع الأساسي: [Serendy_Design_Identity_AR_v1_0.md](file:///c:/Users/ameer/Desktop/Serendy/Docs/Serendy_Design_Identity_AR_v1_0.md) §7 (7.1–7.11) + [AGENTS.md](file:///c:/Users/ameer/Desktop/Serendy/AGENTS.md).
المصدر الوحيد للتوكنات: [motion.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts) و[tokens.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/tokens.ts).

> **حالة التنفيذ:** ⏳ لم تُنفَّذ بعد — بانتظار الموافقة (Plan Mode = قراءة فقط).
> **نسخة الخطة v2:** أُعيد التحقق من تكامل المكتبات في وثائقها الرسمية ومن أخطاء المجتمع، وأُدمجت التصحيحات (انظر §2.3 و§2.4).

---

## 1. الملخص

المشروع يملك رموز حركة ناضجة (`duration`, `easing`, `motion`, `spring`, `gesture`, `haptic`, `useMotion`) لكن **DiscoverView فقط** يستخدمها فعليًا. البقية تعتمد على:
- **تغذية ضغط يدوية مكرّرة** في **24 موضعًا** عبر **11 ملفًا** (`transform: [{ scale: pressed ? opacity.pressedScale : 1 }]`) — تعمل على خيط JS وتُحدث re-render لكل ضغطة.
- **موجة صوتية ثابتة تمامًا** في VoiceSheetView.
- **لا صوت إطلاقًا**: Voice بلا ميكروفون، ولا مؤثرات، و`assets/` بلا ملف صوتي واحد.

الهدف: توحيد الحركة بنمط واحد محترم للأداء وReduce Motion، وإدخال طبقة صوت (تسجيل حقيقي + مؤثرات) وفق هوية Serendy، دون كسر MVVM أو تجاوز التوكنات.

---

## 2. تحليل الوضع الحالي (فحص فعلي)

### 2.1 مواضع تغذية الضغط اليدوية (24 موضعًا / 11 ملفًا)
| الملف | العدد | داخل FlashList؟ |
|---|---|---|
| [DiscoverView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx) | 9 | لا (بطاقة واحدة) — منها شرطية `pressed && canGoPrevious` |
| [SavedView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/saved/view/SavedView.tsx) | 3 | **نعم** — داخل `renderItem` المُعاد تدويره |
| [AssistantView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/assistant/view/AssistantView.tsx) | 2 | لا (ScrollView + composer) |
| [VoiceSheetView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/view/VoiceSheetView.tsx) | 2 | لا — منها تغيير لون عند الضغط |
| [SettingsView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/settings/view/SettingsView.tsx) | 2 | لا |
| [AppErrorFallbackView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/components/AppErrorFallbackView.tsx) | 1 | لا |
| [SerendyTabButton.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/components/navigation/SerendyTabButton.tsx) | 1 | لا (داخل `TabTrigger asChild`) |
| [SerendyTabBar.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/components/navigation/SerendyTabBar.tsx) | 1 | لا |
| [SearchView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/search/view/SearchView.tsx) | 1 | لا |
| [FeedbackSheetView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/feedback/view/FeedbackSheetView.tsx) | 1 | لا |
| [ProductDetailView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/product/view/ProductDetailView.tsx) | 1 | لا — شرطية `pressed && canVisitStore` |

### 2.2 حقائق من الكود
- `opacity.pressedScale = 0.97` موجود في [tokens.ts#L67](file:///c:/Users/ameer/Desktop/Serendy/src/theme/tokens.ts#L67) ومطابق لتعليق DI 7.4 «scale to 0.97» في [motion.ts#L64](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts#L64) → **لا نضيف توكنًا.**
- `useMotion().ms` مُصدَّر في [motion.ts#L100-L104](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts#L100-L104) لكن **بلا أي استدعاء في `src/`**.
- Reanimated **4.7.1** مستخدم في DiscoverView فقط؛ لا `AnimatedPressable` في [src/components](file:///c:/Users/ameer/Desktop/Serendy/src/components).
- **لا `expo-audio` ولا `expo-av`** في [package.json](file:///c:/Users/ameer/Desktop/Serendy/package.json) → مكتبة أصلية جديدة (موافقة Ask First حصلت عليها).
- [VoiceSheetView.tsx#L146-L158](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/view/VoiceSheetView.tsx#L146-L158): `WAVEFORM_HEIGHTS` ثابتة بلا أي أنميشن.
- [VoiceSheetView.tsx#L319-L325](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/view/VoiceSheetView.tsx#L319-L325): `simChip` بارتفاع 36 **بلا `hitSlop`** (مخالفة DI 6.3).
- [SavedView.tsx#L31-L92](file:///c:/Users/ameer/Desktop/Serendy/src/features/saved/view/SavedView.tsx#L31-L92): بطاقات الحفظ تُرسم داخل `renderItem` لـ FlashList → **خطر إعادة التدوير** على أي SharedValue داخلها.
- لا `metro.config.js`؛ `assetExts` الافتراضية تتضمّن `wav` و`mp3` (متحقّق في `node_modules/metro-config/src/defaults/defaults.js`) → `require('@/assets/sfx/*.wav')` يعمل بلا تعديل إعداد.

### 2.3 تكامل المكتبات — مُتحقَّق من الوثائق الرسمية
**Reanimated 4.x (Accessibility / Layout animations / Performance):**
- الافتراضي لكل الحركات `ReduceMotion.System`. عند تفعيله: `withSpring/withTiming` ترجع `toValue` فورًا، و`withDelay` تصبح فورية، و**`withRepeat` (لانهائي/زوجي مع reverse) لا تبدأ**، و`withSequence` تُشغّل ما عُطّل فيه فقط.
- **حركات الدخول/الخروج (Layout Animations):** عند تفعيل Reduce Motion **تصل لنهايتها فورًا (بلا تلاشٍ)، والخروج يُحذف** → تعارض مع DI 7.5 («تلاشٍ ≤150ms»). الحل الرسمي (نفس المثال في الوثيقة): عند التفعيل استخدم `FadeIn.duration(150).reduceMotion(ReduceMotion.Never)` كي يُنفَّذ التلاشي فعلًا.
- كل preset يقبل `.reduceMotion(ReduceMotion)` و`.duration(ms)` و`.withInitialValues(...)`.
- **قيد New Architecture:** `nativeID` يُستخدم داخليًا لحركات الدخول، فإن كان للمكوّن `nativeID` خاص به **لا تُنفَّذ حركة الدخول** (الحل: ضع `nativeID` على `View` يلفّه). وإزالة `View` غير مُحرَّك تُشغّل حركات الخروج لأطفاله لكنها لا تنتظره (يُعالج بـ `collapsable={false}`).
- **الأداء (توصية رسمية):** لا تزيد عن **100 مكوّن متزامن على Android ضعيف و500 على iOS**. كما تُنبّه الوثيقة أن خصائص تحسين اللمس تؤثر في كشف اللمس للمكوّنات ذات `transform` مُتحرّك، وتوصي بأخذ `Pressable` من RNGH في هذه الحالة.

**expo-audio (~58.0.12):**
- `useAudioRecorder(RecordingPresets.HIGH_QUALITY)`، `useAudioRecorderState(recorder)` → `{ isRecording, durationMillis, canRecord }`، `AudioModule.requestRecordingPermissionsAsync()` → `{ granted }`، و`recorder.prepareToRecordAsync() / record() / stop()` مع `recorder.uri` بعد الإيقاف.
- `setAudioModeAsync({ playsInSilentMode, allowsRecording, shouldPlayInBackground, interruptionMode })`.
- **للمشغّل المفرد:** `createAudioPlayer(source)` متاح مباشرة (بلا Hook).
- **config plugin (CNG)** مفاتيحه: `microphonePermission` (iOS NSMicrophoneUsageDescription، و`false` يُعطّل الإذن)، `recordAudioAndroid` (افتراضي `true`)، `enableBackgroundRecording` (افتراضي `false`)، `enableBackgroundPlayback` (**افتراضي `true`**، ويضيف على Android خدمة أمامية وأزرار شاشة القفل).
- **قيد الويب:** MediaRecorder في Chrome يُنتج WebM بلا ميتاداتا مدة، والخيارات غير متسقة عبر المتصفحات → التسجيل الحقيقي **للجوال فقط**.

**FlashList v2 + Reanimated (توثيق Shopify الرسمي):**
- الصفوف **تُعاد تدويرها**، لذا **قيمة مشتركة قد تنتقل لمكوّن غير متعلّق**؛ يجب تصفيرها عند إعادة التدوير بتمرير معرّف فريد (`item.id`) وتصفير عبر `useEffect`.
- حركات الـ layout تتطلب `prepareLayoutAnimationRender()` قبل إدراج/إزالة عنصر.
- مشكلة معروفة في Reanimated (#6203): الأنميشن في المكوّنات المُعاد تدويرها قد لا يُصفَّر صحيحًا.

### 2.4 دروس المجتمع (تحليل)
- **أزرار الضغط:** نمط «plain RN `Pressable` + SharedValue + `withTiming`» هو الأكثر توصية للحركة على خيط UI بلا re-render. البديلان — `Pressable` من RNGH و`GestureDetector` — **أبطأ في التركيب** (قياس مجتمعي: ~770ms مقابل أقل بكثير للـ RN plain). بديل Reanimated 4 CSS API (`createCSSAnimatedComponent(Pressable)`) يعتمد على `useState` للضغط → **re-render عند كل ضغطة**، وهو ما نريد تفاديه داخل الصفوف المُعاد تدويرها.
- **الخلاصة المطبَّقة:** SharedValue + `withTiming` (لا CSS API، ولا RNGH Pressable افتراضيًا).
- **تكرار أنميشن الدخول في FlashList:** شائع ومزعج → **نستثنيه** (يطابق D4).

---

## 3. القرارات والافتراضات

- **D1 — الضغط:** مكوّن واحد `AnimatedPressable` يستبدل 24 موضعًا، يحرّك `scale` على **خيط UI** بلا React state.
- **D2 — التوكن:** إعادة استخدام `opacity.pressedScale` (0.97)؛ لا توكن جديد.
- **D3 — Reduce Motion:** بلا scale؛ تغذية الضغط = تلاشٍ ≤150ms؛ الموجة ثابتة؛ دخول/خروج العناصر = تلاشٍ ≤150ms **صريح** (لا نعتمد على «الوصول الفوري» لحركات layout — §2.3).
- **D4 — الاستثناء الحاسم:** **لا حركات دخول/خروج لصفوف FlashList** (إعادة التدوير تُكرّرها). وكل SharedValue داخل خلية مُعاد تدويرها يُصفَّر عبر معرّف العنصر.
- **D5 — الصوت (بعد التوضيح):** نُثبّت `expo-audio` ونكتب كود المؤثرات بأسماء ملفات محددة، مع **ملفات WAV صامتة صالحة** (عناصر نائبة) كي يُبنى الحزمة، تُستبدل لاحقًا بلا تعديل كود.
- **D6 — Voice (بعد التوضيح):** تسجيل حقيقي + **الإبقاء على النص التجريبي** (stub) حتى توفر عقد STT. **لا تغيير على أي عقد `*_v1`**.
- **D7 — MVVM:** منطق الصوت في `viewmodel/`، العرض نقيّ. لا JSX/StyleSheet في ViewModel.
- **D8 — الويب:** تسجيل حقيقي للجوال فقط؛ ويب = مسار تجريبي. مؤثرات الصوت بحارس ويب.
- **D9 — plugin:** `enableBackgroundPlayback: false` (لا نحتاج خلفية؛ يتفادى خدمة Android الأمامية وأزرار شاشة القفل)، و`enableBackgroundRecording: false`.

---

## 4. التغييرات المقترحة

### المسار (أ) — نظام الحركة

#### A1. `src/components/AnimatedPressable.tsx` (جديد — أعلى قيمة)
**الفكرة:** `const AnimatedPressableBase = Animated.createAnimatedComponent(Pressable)` (RN `Pressable` الأصلي) — لضمان أمانة التخطيط (بلا `View` ملفوف يفسد `flex`/`alignSelf`/`%`). الحركة عبر SharedValue يُكتب من `onPressIn`/`onPressOut` (كتابة JS تُشغّل أنميشن على خيط UI — **بلا re-render**).

**Props:**
- كل `PressableProps` (بما فيها `accessibilityRole/Label`, `hitSlop`, `disabled`, `onPress`, `onPressIn/Out`, `children`).
- `style?: StyleProp<ViewStyle>` (ساكنة) + `pressedStyle?: StyleProp<ViewStyle>` (تُطبَّق أثناء الضغط فقط — لحالات تغيير اللون).
- `pressFeedback?: 'scale' | 'opacity' | 'none'` (افتراضي `'scale'`؛ الشرطية مثل `canGoPrevious`/`canVisitStore` تُمرِّر `'none'`).
- `scaleTo?: number` (افتراضي `opacity.pressedScale`).
- **`recycleKey?: string | number`** — عند تمريره يُصفَّر `scale`/`opacity` إلى 1 في `useEffect([recycleKey])` (متطلب FlashList؛ مطابق لتوصية توثيق FlashList وإصلاح مشكلة #6203).
- `ref`/`forwardRef` للحفاظ على `TabTrigger asChild`.

**النمط:**
```ts
const scale = useSharedValue(1);
const pressAlpha = useSharedValue(1);
const reduced = useMotion().reduced;
const aStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }], opacity: pressAlpha.value }));
// onPressIn: reduced ? pressAlpha.value = withTiming(0.88, { duration: duration.short3 })
//                    : scale.value = withTiming(scaleTo, motion.press)
// onPressOut: إرجاع القيمتين إلى 1 بنفس التوكن.
```
- `disabled` → `opacity.disabled` (0.5).

> **لماذا RN Pressable لا RNGH (توثيق رسمي + قياس مجتمعي):** توصية Reanimated بأخذ `Pressable` من RNGH تخصّ الحالات التي **يُزيح فيها `transform` حدود اللمس** (translate/scale-up). عندنا **تصغير مركزي إلى 0.97** → مساحة اللمس تبقى ≥ المرئي، فلا ضياع للمسات؛ و RN Pressable أخفّ في التركيب. (بديل احتياطي موثّق: RNGH `Pressable` إن ظهرت مشكلة كشف لمس.)

**الاستبدال:** تحويل الـ 24 موضعًا؛ وتغييرات اللون عند الضغط (مثل `theme.accentFillPressed`) → `pressedStyle`. وفي `SavedCard` نمرّر `recycleKey={item.productId}`.

#### A2. `src/features/voice/view/VoiceWaveform.tsx` (جديد)
- مكوّن يقبل `bars: number[]` و`active: boolean`؛ كل عمود `Animated.View` بـ `useAnimatedStyle` (scaleY) مع `withRepeat(withSequence(...))` وتأخير متدرّج.
- **Reduce Motion:** عند `reduced` → **بلا تشغيل** (أعمدة ثابتة) — DI 7.5 (أوقف التكرار)، ومطابق سلوك `withRepeat` الرسمي.
- 10 أعمدة فقط (أقل بكثير من ميزانية 100).
- يُستبدل الاستدعاء الثابت في [VoiceSheetView.tsx#L146-L158](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/view/VoiceSheetView.tsx#L146-L158).

#### A3. دخول/خروج محدود (D4)
تُضاف外边 `preset` مشتركة في [motion.ts](file:///c:/Users/ameer/Desktop/Serendy/src/theme/motion.ts) تُبنى على التصحيح الرسمي (§2.3):
```ts
export function enterPreset(reduced: boolean) {
  return reduced
    ? FadeIn.duration(duration.short3).reduceMotion(ReduceMotion.Never)
    : FadeInDown.duration(motion.enter.duration).reduceMotion(ReduceMotion.System);
}
```
(وكذلك `exitPreset` بـ `FadeOut`/`FadeOutDown` ومدة `motion.exit`، وعند `reduced` → `FadeOut.duration(duration.short3).reduceMotion(ReduceMotion.Never)`).
تُطبَّق على عناصر **غير مُعاد تدويرها** فقط:
- **Voice:** بطاقة الخطأ تدخل بتلاشٍ + إزاحة 8px.
- **Search:** شرائح الفلتر النشطة في `SearchListHeader` (خارج القائمة) تدخل/تخرج.
- **Product:** محتوى `ready` يدخل بتلاشٍ + إزاحة 8px.
- **Saved/Search/Assistant:** حالات الفراغ (empty) — خارج FlashList.
- **مستثنى صراحةً:** أي صف داخل `FlashList` (D4). عند الحاجة مستقبلاً يُستخدم `prepareLayoutAnimationRender()`.
- ملاحظة `nativeID`: لا نضع `nativeID` على المكوّنات المُحرّكة (أو على `View` يلفّها) تفاديًا لتعطيل حركة الدخول.

#### A4. اتساق `useMotion().ms`
- استخدام `ms(duration)` في فروع Reduce Motion الجديدة، واستبدال القيمتين الحرفيتين `duration.short3` في فروع Reduce Motion داخل [DiscoverView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/discover/view/DiscoverView.tsx) بـ `ms(...)` لتوثيق السقف من مصدر واحد.

#### A5. ميزانية الأداء
- كل الحركات على خيط UI بقيم مشتركة؛ لا قراءة SharedValue على خيط JS.
- حدّ متزامن: ≤100 (Android ضعيف) / ≤500 (iOS) — الموجة = 10، الضغط = 1/زر.
- إزالة re-renders الضغط في خلايا FlashList (تحويل `style={({pressed}) => ...}` إلى ساكنة + `AnimatedPressable`).

---

### المسار (ب) — الصوت والاهتزاز

#### B1. تثبيت `expo-audio` + plugin
- `npx expo install expo-audio`.
- في [app.json](file:///c:/Users/ameer/Desktop/Serendy/app.json) ضمن `plugins`:
  ```json
  ["expo-audio", {
    "microphonePermission": "Serendy يستخدم الميكروفون للبحث الصوتي.",
    "recordAudioAndroid": true,
    "enableBackgroundRecording": false,
    "enableBackgroundPlayback": false
  }]
  ```
- CNG فقط؛ لا تعديل يدوي على `ios/`/`android/`. المكتبة تستلزم **إعادة بناء dev client**.

#### B2. البحث الصوتي الحقيقي (مع الإبقاء على النص التجريبي — D6)
**الملف:** [useVoiceViewModel.ts](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/viewmodel/useVoiceViewModel.ts).
- `useAudioRecorder(RecordingPresets.HIGH_QUALITY)` + `useAudioRecorderState(recorder)`.
- عند البدء: `AudioModule.requestRecordingPermissionsAsync()` → إن `!granted`: `status='permission_denied'` + `haptic.error()`.
- `setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true })` قبل التسجيل، وإرجاع الوضع الافتراضي بعده (نمنع تعارض إعداد الصوت مع مؤثرات SFX).
- البدء: `prepareToRecordAsync()` ثم `record()` + `haptic.record(true)`؛ الإيقاف: `stop()` + `haptic.record(false)`.
- **حالات حقيقية:** `permission_denied` (رفض فعلي)، `cancelled` (إغلاق الورقة أثناء التسجيل → stop + تجاهل)، `no_speech` (مدة `durationMillis` ≈ 0.5s). `failed`/`unsupported_language`/`offline` تبقى عبر أزرار المحاكاة (MB 5.5).
- **النص:** يبقى stub (`'bag under 80'`) مع تعليق أنه بانتظار عقد STT.
- **الموجة:** ارتفاع الأعمدة من `recorderState` (أو metering) → `VoiceWaveform` (A2).
- **الويب:** المسار التجريبي (D8 — قيد MediaRecorder في §2.3).

#### B3. المؤثرات الصوتية (D5)
**الملف الجديد:** `src/lib/sfx.ts`.
- مشغّل مفرد عبر `createAudioPlayer(source)` (متاح رسميًا)، **حارس ويب** + `try/catch` (لا يرمي أبدًا)، و`play()` مع `seekTo(0)` لإعادة التشغيل.
- ملفات تحت `assets/sfx/`: `save-on.wav`, `save-off.wav`, `error.wav`, `send.wav`.
- **تمكين البناء:** توليد ملفات WAV صامتة صالحة (header 44 بايت) بأسماء أعلاه عبر سكربت **مؤقّت في `%TEMP%`** ثم تُستبدل بملفات حقيقية لاحقًا (Metro يدعم `wav` افتراضيًا — §2.2).
- مواضع الاستدعاء (بحد أدنى، DI §7.6 — لا كل نقرة): `save-on/off` مع `haptic.save`، `error` مع `haptic.error`، `send` عند إرسال البحث الصوتي.
- **الصمت:** لا نفرض `playsInSilentMode: true` للمؤثرات (تُحترم حالة الكتم)؛ يُضبط وضع التسجيل للتسجيل فقط.

#### B4. مراجعة الاهتزاز (بلا توسيع)
- التحقق من أن `haptic.select()` يُطلَق **عند التغيير الفعلي فقط** (شرائح الفلتر/مفاتيح الإعدادات) — DI 7.6 + درس الذاكرة. لا لحظات جديدة بلا نص في DI.

#### B5. فجوة مساحة اللمس (Voice)
- إضافة `hitSlop` لـ `simChip` في [VoiceSheetView.tsx](file:///c:/Users/ameer/Desktop/Serendy/src/features/voice/view/VoiceSheetView.tsx) (6px لكل جهة → ≥48) مع الحفاظ على المظهر.

---

## 5. المخاطر والمعالجات
| المخاطرة | المعالجة |
|---|---|
| انتقال SharedValue بين صفوف FlashList المُعاد تدويرها | `recycleKey` في `AnimatedPressable` + تصفير في `useEffect` (توصية FlashList الرسمية) |
| تعطيل/تكرار حركات الدخول في القوائم | استثناء FlashList صراحةً (D4) |
| Reduce Motion يُلغي التلاشي في حركات layout (وصول فوري) | `FadeIn/FadeOut.duration(150).reduceMotion(ReduceMotion.Never)` (§2.3) |
| كشف اللمس مع transform | تصغير مركزي 0.97 (مساحة اللمس ≥ المرئي)؛ بديل احتياطي RNGH `Pressable` |
| `nativeID` يعطّل حركة الدخول | وضعه على `View` ملفوف أو عدم استخدامه |
| فشل البناء لغياب ملفات SFX | عناصر WAV نائبة صالحة (D5) |
| تعارض audio mode بين التسجيل والمؤثرات | ضبط `allowsRecording` حول التسجيل فقط وإرجاعه بعده |
| تكرار حركة الضغط في خلية مُعاد تدويرها | فصل حالة الضغط عن الـ render عبر SharedValue |

---

## 6. الملفات المتأثرة (ملخّص)
| الملف | التعديل |
|---|---|
| `src/components/AnimatedPressable.tsx` | **جديد** — الضغط الموحّد (+ `recycleKey`) |
| `src/features/voice/view/VoiceWaveform.tsx` | **جديد** — موجة متحركة |
| `src/lib/sfx.ts` | **جديد** — مشغّل المؤثرات |
| `src/theme/motion.ts` | إضافة `enterPreset`/`exitPreset` + توثيق |
| `src/features/voice/viewmodel/useVoiceViewModel.ts` | تسجيل حقيقي + حالات |
| `src/features/voice/view/VoiceSheetView.tsx` | `VoiceWaveform` + `AnimatedPressable` + `hitSlop` |
| `src/features/discover/view/DiscoverView.tsx` | 9 مواضع → `AnimatedPressable` + `ms()` |
| `src/features/saved/view/SavedView.tsx` | 3 → `AnimatedPressable` (+`recycleKey`) + دخول empty |
| `src/features/assistant/view/AssistantView.tsx` | 2 → `AnimatedPressable` |
| `src/features/settings/view/SettingsView.tsx` | 2 → `AnimatedPressable` |
| `src/features/search/view/SearchView.tsx` | 1 → `AnimatedPressable` + دخول/خروج شرائح الفلتر |
| `src/features/product/view/ProductDetailView.tsx` | 1 → `AnimatedPressable` + دخول المحتوى |
| `src/features/feedback/view/FeedbackSheetView.tsx` | 1 → `AnimatedPressable` |
| `src/components/AppErrorFallbackView.tsx` | 1 → `AnimatedPressable` |
| `src/components/navigation/SerendyTabButton.tsx` / `SerendyTabBar.tsx` | 1+1 → `AnimatedPressable` |
| `assets/sfx/*.wav` | **جديد** — عناصر نائبة صامتة |
| `app.json` / `package.json` | plugin `expo-audio` + الحزمة |

---

## 7. خطوات التحقق
1. `npx tsc --noEmit` = **0 أخطاء**.
2. `npx expo lint` = **0 تحذيرات** (hooks/deps).
3. `npx expo-doctor` — توافق `expo-audio`.
4. **بناء dev client جديد** (لا Expo Go) واختبار على جهاز حقيقي:
   - الضغط: كل الأزرار تُصغِّر 0.97 على خيط UI بسلاسة (Perf Monitor)، وبلا re-render لخلايا Saved.
   - Voice: طلب إذن فعلي، تسجيل حقيقي، موجة تتفاعل، `permission_denied`/`cancelled` واقعيتان، النص stub.
   - SFX: تُسمع بعد استبدال العناصر النائبة، وبلا كسر إن غابت.
   - تنقّل التبويبات سليم (تحويل `TabTrigger asChild`).
   - تمرير Saved بسرعة أثناء/بعد ضغط بطاقة لا يُظهر بطاقة مُصغَّرة خاطئة (اختبار `recycleKey`).
5. **Reduce Motion مفعّل:** بلا scale، تلاشٍ ≤150ms فقط، الموجة ثابتة، ودخول/خروج العناصر تلاشٍ ≤150ms.
6. **جولة لقطات:** `scripts/shoot.mjs` على `PORT=8090` لكل الأسطح/الأحجام/الثيمين، والتحقق من عدم وجود صور فارغة (≥21KB).
7. **الأداء:** بلا قراءة SharedValue على خيط JS، و60fps عند السحب/الضغط على Android ضعيف و120Hz (DI 7.10).

---

## 8. خارج النطاق
- **STT الحقيقي** (يحتاج عقدًا خلفيًا — Ask First): النص يبقى stub.
- **حركات دخول لصفوف FlashList** (D4): تتطلب `prepareLayoutAnimationRender` وقد تُكرَّر.
- **`NativeTabs`** (DI §7.11 [مفتوح]) — بلا تغيير.
- **توسعة `haptic` بلحظات غير مذكورة في DI §7.6** و**Pulsar** — مؤجّلة.
- **تحذير DOM الويب** في Saved/Assistant — خارج النطاق.
