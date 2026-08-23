/**
 * clinicalTestsData.js — Exam Technique Reference
 * --------------------------------------------------------------------
 * Reference only — "what is this test for, how do I perform it" — not
 * interactive tools, since these need physical equipment and the patient
 * in front of you. The one exception is Amsler Grid, which the phone
 * screen itself can actually serve as the test stimulus for — see the
 * `interactive: 'amsler'` flag below, which the UI uses to show a
 * "Open Live Grid" button instead of just text.
 */

export const CLINICAL_TESTS = [
  {
    key: 'va',
    evidenceSource: 'AAO Basic and Clinical Science Course — Optics, Refraction',
    title: 'حدة الإبصار (Visual Acuity)',
    category: 'أساسي',
    whatFor: 'القياس الأساسي لوظيفة الإبصار المركزي — أول خطوة بأي فحص عيون تقريباً.',
    howTo: [
      'استخدمي لوحة Snellen أو ETDRS على مسافة 6م (أو 3م مع مضاعفة الرقم)',
      'افحصي كل عين منفردة (غطي العين الأخرى دون ضغط)',
      'ابدئي من الأعلى ونزلي حتى يخطئ المريض بأكثر من نصف الحروف بالسطر',
      'سجّلي بصيغة كسر (مثل 20/40) — استخدمي Pinhole لو الحدة ضعيفة لتمييز خطأ انكساري عن مرضي',
    ],
  },
  {
    key: 'duochrome',
    evidenceSource: 'Standard optometric refraction technique — longitudinal chromatic aberration principle',
    title: 'اختبار الدوكروم (Duochrome Test)',
    category: 'انكسار',
    whatFor: 'تأكيد الوصفة الانكسارية النهائية — يستغل الانحراف اللوني الطولي للعين لمعرفة إن كانت العين under أو over-corrected.',
    howTo: [
      'اعرضي شاشة نصفها أحمر ونصفها أخضر مع حروف بنفس الحجم بكل جهة',
      'اسألي: أي جهة الحروف أوضح — الأحمر أم الأخضر؟',
      'التصحيح المثالي: وضوح متساوٍ تقريباً (الأحمر أوضح بدرجة بسيطة مقبول)',
      'لو الأخضر أوضح بكثير → القوة الموجبة زائدة (over-plussed)؛ لو الأحمر أوضح بكثير → تحتاج قوة موجبة أكثر',
    ],
  },
  {
    key: 'colorvision',
    evidenceSource: 'Ishihara, S. — Tests for Colour-Blindness (standard clinical use)',
    title: 'اختبار عمى الألوان (Ishihara)',
    category: 'أساسي',
    whatFor: 'كشف قصور الرؤية اللونية الخلقي (عمى الألوان الأحمر-الأخضر غالباً) أو المكتسب (أمراض العصب البصري).',
    howTo: [
      'اعرضي كل لوحة على مسافة ~75سم بإضاءة طبيعية جيدة',
      'أعطي المريض 3 ثوانٍ لقراءة الرقم/الشكل بكل لوحة',
      'كل عين منفردة إن كان الاشتباه مكتسباً (أحادي الجانب)',
      'أخطاء متعددة ثابتة بنمط معين توحي بقصور خلقي؛ تدهور حديث أو أحادي الجانب يستدعي تقييم العصب البصري',
    ],
  },
  {
    key: 'contrast',
    evidenceSource: 'Pelli-Robson Contrast Sensitivity Chart — standard clinical technique',
    title: 'حساسية التباين (Contrast Sensitivity)',
    category: 'وظيفي',
    whatFor: 'يكشف قصور وظيفي بالرؤية لا تُظهره حدة الإبصار العادية — مفيد بمتابعة الساد المبكر، اعتلال الشبكية، وتقييم الشكوى الوظيفية رغم VA جيدة.',
    howTo: [
      'اعرضي بطاقات/شاشة بها أنماط بتباين متدرج (Pelli-Robson أو مشابه)',
      'اطلبي من المريض تحديد أضعف نمط يقدر يميّزه',
      'كل عين منفردة، بنفس الإضاءة القياسية في كل مرة',
      'يفيد بمقارنة التدهور بمرور الوقت أكثر من قيمة مفردة واحدة',
    ],
  },
  {
    key: 'worth4dot',
    evidenceSource: 'Worth, C. — original description 1903; standard strabismus exam technique',
    title: 'اختبار الأربع نقاط (Worth 4 Dot)',
    category: 'حول ورؤية مزدوجة',
    whatFor: 'تقييم الرؤية المجهرية (binocular vision) ووجود كبت (suppression) أو ازدواج.',
    howTo: [
      'يلبس المريض نظارة حمراء/خضراء (أحمر لعين، أخضر للأخرى)',
      'اعرضي جهاز أو ضوء Worth 4 dot (نقطتين خضراوين، نقطة حمراء، نقطة بيضاء)',
      'اسألي كم نقطة يرى ولونها',
      '4 نقاط = رؤية مجهرية طبيعية أو تراكب. نقطتان حمراء أو 3 خضراء = كبت لعين. 5 نقاط متبادلة = ازدواج (diplopia)',
    ],
  },
  {
    key: 'okn',
    evidenceSource: 'AAO Basic and Clinical Science Course — Pediatric Ophthalmology and Strabismus',
    title: 'الرأرأة البصرية الحركية (OKN)',
    category: 'حركة عين وعصبي',
    whatFor: 'تقييم موضوعي للرؤية عند الرضّع/المرضى غير المتعاونين، وتقييم بعض حالات الرأرأة والمسارات العصبية البصرية.',
    howTo: [
      'اعرضي أسطوانة أو شريط مخطط متحرك أفقياً أمام المريض',
      'راقبي حركة العين: يجب أن تتبع الخط ثم ترتد بسرعة (نمط سن المنشار)',
      'غياب الاستجابة قد يوحي بضعف بصري شديد أو مشكلة بالمسار العصبي',
      'يُستخدم أيضاً لتقدير الرؤية تقريبياً عند من لا يقدر يتعاون بفحص الحدة التقليدي',
    ],
  },
  {
    key: 'hirschberg',
    evidenceSource: 'Hirschberg, J. — original 1886; standard strabismus estimation technique',
    title: 'اختبار هيرشبرغ (Hirschberg)',
    category: 'حول ورؤية مزدوجة',
    whatFor: 'تقدير سريع وتقريبي لدرجة الحول عند الأطفال أو من لا يتعاون مع اختبارات التغطية الدقيقة.',
    howTo: [
      'وجّهي ضوء قلمي مباشر لعيني المريض من مسافة ~33سم',
      'لاحظي موقع انعكاس الضوء على القرنية بكل عين',
      'الانعكاس المتماثل بمركز الحدقتين = طبيعي',
      'انزياح الانعكاس نحو الحافة الأنفية = حول خارجي (exotropia)، ونحو الصدغية = حول داخلي (esotropia) — كل ملم انزياح ≈ 7 درجات منشورية تقريباً',
    ],
  },
  {
    key: 'covertest',
    evidenceSource: 'Standard strabismus exam technique — AAO BCSC Pediatric Ophthalmology',
    title: 'اختبار التغطية (Cover / Red Screen Test)',
    category: 'حول ورؤية مزدوجة',
    whatFor: 'الطريقة الأدق لكشف وقياس الحول الظاهر (tropia) والكامن (phoria).',
    howTo: [
      'اطلبي من المريض تثبيت النظر على هدف بعيد',
      'غطي عين واحدة وراقبي حركة العين الأخرى (غير المغطاة) — أي حركة تصحيحية تعني حول ظاهر بتلك العين',
      'ارفعي الغطاء بسرعة وراقبي هل ترجع العين المغطاة لحركة تصحيحية (يكشف الحول الكامن/phoria)',
      'كرري مع تثبيت قريب (33سم) وبعيد (6م) — الفرق بينهما يوجّه التشخيص (تكيّفي أم لا)',
    ],
  },
  {
    key: 'threestep',
    evidenceSource: 'Parks, M.M. — 1958; Bielschowsky head-tilt test',
    title: 'اختبار الخطوات الثلاث (Parks-Bielschowsky)',
    category: 'حول ورؤية مزدوجة',
    whatFor: 'تحديد العضلة المسؤولة عن شلل عضلة عمودية واحدة (غالباً العضلة المائلة العلوية/الرابع القحفي).',
    howTo: [
      'الخطوة 1: أي عين أعلى بالنظر المستقيم؟ (يحدد 4 عضلات محتملة)',
      'الخطوة 2: هل الانحراف يزداد بالنظر يميناً أم يساراً؟ (يضيّق لعضلتين)',
      'الخطوة 3: هل يزداد الانحراف بإمالة الرأس يميناً أم يساراً (اختبار بيلشوفسكي)؟ يحدد العضلة الوحيدة المسؤولة',
      'يُستخدم أساساً لتشخيص شلل العصب الرابع (Trochlear) — الانحراف يزداد بإمالة الرأس للجهة المصابة',
    ],
  },
  {
    key: 'schirmer',
    evidenceSource: 'Schirmer, O. — original 1903; standard dry eye exam technique',
    title: 'اختبار شيرمر (Schirmer Test)',
    category: 'سطح العين',
    whatFor: 'قياس كمي لإنتاج الدموع — يفيد بتشخيص جفاف العين الشديد ونقص الإفراز المائي تحديداً.',
    howTo: [
      'ضعي شريط ورقي معياري بالثلث الخارجي للجفن السفلي',
      'اطلبي إغلاق العين برفق لمدة 5 دقائق (بدون تخدير موضعي = يقيس الإفراز الأساسي + المنعكس)',
      'قيسي طول الترطيب بالمليمتر',
      '≤5mm خلال 5 دقائق يوحي بجفاف مائي واضح؛ استخدام تخدير موضعي قبل الاختبار يعزل الإفراز الأساسي فقط',
    ],
  },
  {
    key: 'fluorescein',
    evidenceSource: 'Standard slit-lamp exam technique — AAO BCSC External Disease and Cornea',
    title: 'تصبيغ الفلوريسين (Fluorescein Staining)',
    category: 'سطح العين وقرنية',
    whatFor: 'كشف عيوب الظهارة القرنية/الملتحمية (سحجات، تقرحات، جفاف سطحي) وتقييم الفيلم الدمعي.',
    howTo: [
      'ضعي قطرة فلوريسين أو المسي بشريط فلوريسين مبلل بمحلول ملحي',
      'افحصي بضوء أزرق كوبالت بالمصباح الشقي',
      'المناطق المصابة تظهر خضراء فسفورية واضحة',
      'راقبي أيضاً وقت تفكك الفيلم الدمعي (TBUT) — الوقت من آخر رمشة حتى ظهور أول نقطة جفاف بالفيلم'],
  },
  {
    key: 'accommodation',
    evidenceSource: 'Hofstetter formula for expected amplitude of accommodation by age',
    title: 'سعة التكيّف (Amplitude of Accommodation)',
    category: 'انكسار',
    whatFor: 'تحديد قدرة العين على التكيّف للقريب — أساس تحديد إضافة القراءة (near add) بدقة.',
    howTo: [
      'ثبّتي التصحيح البعيد أولاً',
      'قرّبي بطاقة قراءة صغيرة تدريجياً حتى يبدأ الخط بالتشوش (نقطة القرب)',
      'سجّلي المسافة بالسم واحسبي السعة بالديوبتر (100 ÷ المسافة بالسم)',
      'قارني بالمعدل الطبيعي حسب العمر (طريقة Hofstetter: الحد الأدنى المتوقع = 15 − (0.25 × العمر))'],
  },
  {
    key: 'rapd',
    evidenceSource: 'Standard neuro-ophthalmic exam technique — swinging flashlight test',
    title: 'اختبار الضوء المتأرجح (RAPD / Swinging Flashlight)',
    category: 'عصبي',
    whatFor: 'كشف خلل عصبي بصري أحادي أو غير متماثل بين العينين (اعتلال عصب بصري، انسداد شرياني/وريدي شديد).',
    howTo: [
      'أظلمي الغرفة نسبياً واطلبي التثبيت على هدف بعيد',
      'حرّكي الضوء بسرعة بين العينين كل 2-3 ثوانٍ',
      'راقبي استجابة الحدقة: يجب أن تنقبض بكلا الانتقالين',
      'اتساع الحدقة بدلاً من الانقباض عند نقل الضوء لعين معينة = RAPD إيجابي بتلك العين (خلل بالمسار الوارد)'],
  },
  {
    key: 'amsler',
    evidenceSource: 'Amsler, M. — original 1947; standard macular self-monitoring technique',
    title: 'شبكة أمسلر (Amsler Grid)',
    category: 'بقعة وشبكية',
    whatFor: 'كشف تشوه أو فقدان مركزي بالرؤية (metamorphopsia/scotoma) — الأداة الأساسية لمتابعة الضمور البقعي والوذمة البقعية ذاتياً.',
    howTo: [
      'يمسك المريض الشبكة أو الشاشة على بعد ~30سم بإضاءة جيدة، نظارة القراءة إن وجدت',
      'يغطي عين واحدة ويثبت النظر على النقطة المركزية',
      'يسأل: هل الخطوط كلها مستقيمة ومتوازية؟ هل فيه مناطق مفقودة أو ضبابية؟',
      'أي تشوه أو انقطاع جديد بالخطوط = إشارة إنذار مبكر تستدعي فحص عاجل (خاصة بمرضى AMD الرطب أو المتابَعين بعد حقن Anti-VEGF)',
    ],
    interactive: 'amsler',
  },
];

export const TEST_CATEGORIES = [...new Set(CLINICAL_TESTS.map(t => t.category))];
