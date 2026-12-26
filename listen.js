/* ================================================================
   قسم الاستماع — تنظيم Spotify الكامل بهوية «كن مع الله»
   • مكتبة كاملة من القراء (MP3Quran v3) مع Pagination + صور ويكيبيديا العربية
   • مكتبة ضخمة من الإذاعات المباشرة (MP3Quran Radios API v3) في شبكة واضحة
   • قوائم مختارة، أعجبني/المفضلة، وقوائم تشغيل شخصية كاملة (إنشاء/إضافة/حذف/تشغيل)
   • مشغل صوت مركزي واحد لا يتوقف عند التنقل، ويدعم الوضع الليلي واستوديو المظهر
   ================================================================ */
(function () {
  const container = document.getElementById('view-listen');
  if (!container) return;

  const FAV_SURAHS_KEY = 'kon_sp_fav_surahs_v1';
  const FAV_RECITERS_KEY = 'kon_sp_fav_reciters_v1';
  const PLAYLISTS_KEY = 'kon_sp_playlists_v1';
  const PHOTOS_CACHE_KEY = 'kon_reciter_photos_v3';
  const LAST_KEY = 'kon_sp_last_v1';

  const FALLBACK_RECITERS = [
    { id: 'alafasy', name: 'مشاري راشد العفاسي', wiki: 'مشاري العفاسي', server: 'https://server8.mp3quran.net/afs/', country: 'الكويت', riwayah: 'حفص عن عاصم', bio: 'قارئ وإمام كويتي يتميز بصوت عذب وواضح.' },
    { id: 'sudais', name: 'عبد الرحمن السديس', wiki: 'عبد الرحمن السديس', server: 'https://server11.mp3quran.net/sds/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام وخطيب المسجد الحرام بمكة المكرمة.' },
    { id: 'maher', name: 'ماهر المعيقلي', wiki: 'ماهر المعيقلي', server: 'https://server12.mp3quran.net/maher/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام المسجد الحرام بمكة المكرمة بتلاوة هادئة خاشعة.' },
    { id: 'yasser', name: 'ياسر الدوسري', wiki: 'ياسر الدوسري', server: 'https://server11.mp3quran.net/yasser/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام المسجد الحرام بصوت مؤثر وخاشع.' },
    { id: 'husary', name: 'محمود خليل الحصري', wiki: 'محمود خليل الحصري', server: 'https://server13.mp3quran.net/husr/', country: 'مصر', riwayah: 'حفص عن عاصم', bio: 'شيخ عموم المقارئ المصرية وأحد أعلام التلاوة المتقنة.' },
    { id: 'minshawi', name: 'محمد صديق المنشاوي', wiki: 'محمد صديق المنشاوي', server: 'https://server10.mp3quran.net/minsh/', country: 'مصر', riwayah: 'حفص عن عاصم', bio: 'أحد أعظم قراء مدرسة التلاوة المصرية.' },
    { id: 'shuraim', name: 'سعود الشريم', wiki: 'سعود الشريم', server: 'https://server7.mp3quran.net/shur/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'قارئ متميز وإمام سابق للمسجد الحرام.' },
    { id: 'ghamdi', name: 'سعد الغامدي', wiki: 'سعد الغامدي', server: 'https://server7.mp3quran.net/s_gmd/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'قارئ سعودي معروف بتلاوته المتوازنة الصافية.' },
    { id: 'qatami', name: 'ناصر القطامي', wiki: 'ناصر القطامي', server: 'https://server6.mp3quran.net/qtm/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام وقارئ سعودي بتلاوات خاشعة مميزة.' },
    { id: 'ayyub', name: 'محمد أيوب', wiki: 'محمد أيوب', server: 'https://server8.mp3quran.net/ayyub/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام المسجد النبوي الشريف رحمه الله.' },
    { id: 'basit', name: 'عبد الباسط عبد الصمد', wiki: 'عبد الباسط عبد الصمد', server: 'https://server7.mp3quran.net/basit/', country: 'مصر', riwayah: 'حفص عن عاصم', bio: 'صوت السماء وأيقونة التلاوة الخالدة.' },
    { id: 'jaber', name: 'علي جابر', wiki: 'علي عبد الله جابر', server: 'https://server11.mp3quran.net/a_jbr/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام المسجد الحرام رحمه الله بصوته النقي.' },
    { id: 'ajamy', name: 'أحمد بن علي العجمي', wiki: 'أحمد العجمي', server: 'https://server10.mp3quran.net/ajm/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'قارئ سعودي معروف بصوته الجهوري العذب.' },
    { id: 'hudaifi', name: 'علي الحذيفي', wiki: 'علي الحذيفي', server: 'https://server9.mp3quran.net/hthfi/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام وخطيب المسجد النبوي الشريف.' },
    { id: 'tablawi', name: 'محمد محمود الطبلاوي', wiki: 'محمد محمود الطبلاوي', server: 'https://server12.mp3quran.net/tblawi/', country: 'مصر', riwayah: 'حفص عن عاصم', bio: 'أحد أعلام مدرسة التلاوة المصرية الأصيلة.' },
    { id: 'banna', name: 'محمود علي البنا', wiki: 'محمود علي البنا', server: 'https://server8.mp3quran.net/bna/', country: 'مصر', riwayah: 'حفص عن عاصم', bio: 'قارئ مصري كبير بصوته الخاشع المتقن.' },
    { id: 'juhany', name: 'عبد الله عواد الجهني', wiki: 'عبد الله عواد الجهني', server: 'https://server13.mp3quran.net/jhn/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام المسجد الحرام بمكة المكرمة.' },
    { id: 'baleela', name: 'بندر بليلة', wiki: 'بندر بليلة', server: 'https://server6.mp3quran.net/balilah/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام وخطيب المسجد الحرام.' },
    { id: 'abkar', name: 'إدريس أبكر', wiki: 'إدريس أبكر', server: 'https://server6.mp3quran.net/abkr/', country: 'اليمن', riwayah: 'حفص عن عاصم', bio: 'قارئ وإمام معروف بصوته المؤثر.' },
    { id: 'fares', name: 'فارس عباد', wiki: 'فارس عباد', server: 'https://server8.mp3quran.net/frs_a/', country: 'اليمن', riwayah: 'حفص عن عاصم', bio: 'قارئ يمني يتميز بتلاوته الخاشعة.' }
  ];

  // ترتيب أولوية القراء
  const PRIORITY_RECITERS = [
    'مشاري راشد العفاسي', 'عبد الباسط عبد الصمد', 'ماهر المعيقلي', 'سعد الغامدي', 'ياسر الدوسري',
    'محمد صديق المنشاوي', 'محمود خليل الحصري', 'عبد الرحمن السديس', 'سعود الشريم', 'ناصر القطامي',
    'فارس عباد', 'أحمد بن علي العجمي', 'إسلام صبحي', 'هزاع البلوشي', 'إدريس أبكر',
    'خالد الجليل', 'محمد أيوب', 'علي جابر', 'أبو بكر الشاطري', 'مصطفى إسماعيل',
    'محمد رفعت', 'محمود علي البنا', 'محمد جبريل', 'هاني الرفاعي', 'بندر بليلة',
    'عبد الله عواد الجهني', 'صلاح البدير', 'علي عبد الرحمن الحذيفي', 'عبد المحسن القاسم', 'حسين آل الشيخ',
    'عبد الباري الثبيتي', 'صلاح بو خاطر', 'توفيق الصايغ', 'محمد اللحيدان', 'عبد الله بصفر',
    'عادل الكلباني', 'نبيل الرفاعي', 'أحمد الحواشي', 'عبد الودود حنيف', 'يحيى حوا',
    'عبد الرشيد صوفي', 'عمر القزابري', 'العيون الكوشي', 'ياسين الجزائري', 'توفيق النوري',
    'عبد العزيز الأحمد', 'إبراهيم الأخضر', 'محمد الطبلاوي', 'الشحات محمد أنور', 'محمود الشحات أنور',
    'رعد محمد الكردي', 'وديع اليمني', 'شريف مصطفى', 'عبد الرحمن مسعد', 'حمزة بوديب',
    'منصور السالمي', 'نايف الفيصل', 'بدر التركي', 'عبد الله الخلف', 'صالح آل طالب',
    'خالد القحطاني', 'محمد المحيسني', 'عبد الله المطرود', 'زكي داغستاني', 'سهل ياسين',
    'عادل ريان', 'أحمد نعينع', 'راغب مصطفى غلوش', 'عبد الفتاح الشعشاعي', 'كامل يوسف البهتيمي',
    'طه الفشني', 'عنتر سعيد مسلم', 'صديق أحمد حمدون', 'نورين محمد صديق', 'الزين محمد أحمد',
    'الفاتح محمد الزبير', 'عبد الله كامل', 'مصطفى اللاهوني', 'شعبان الصياد', 'سعيد محمد نور',
    'محمود صديق المنشاوي', 'أحمد عامر', 'إبراهيم الجبرين', 'خالد المهنا', 'محمد عبد الكريم',
    'مفتاح السلطني', 'الدوكالي محمد العالم', 'طارق عبد الغني دعوب', 'عبد الهادي كناكري', 'محمد صالح عالم شاه',
    'جمعان العصيمي', 'حاتم فريد الواعر', 'ماجد الزامل', 'عبد الله خياط', 'محمد رشاد الشريف',
    'عماد زهير حافظ', 'لاشين أبو الخير', 'رزق خليل حبة', 'إبراهيم العسيري', 'إبراهيم الدوسري',
    'أحمد السويلم', 'أحمد الطرابلسي', 'أحمد المصباحي', 'أحمد خليل شاهين', 'أحمد ديبان',
    'أحمد سعود', 'أحمد صابر', 'أحمد محمد طاهر', 'أكرم العلاقمي', 'الحسين العزازي',
    'الحسيني العزازي', 'العشري عمران', 'الفاتح الزبير', 'القارئ ياسين', 'بندر نعمان',
    'تركي الرميح', 'جاسم الأميري', 'جمال شاكر عبد الله', 'حاتم المالكي', 'حجاج الهنداوي',
    'حسن صالح', 'حسن محمد صالح', 'حمد الدغريري', 'خالد أبو شادي', 'خالد الوهيبي',
    'خالد عبد الكافي', 'خليفة الطنيجي', 'داود حمزة', 'رشيد إفراد', 'رشيد بلعالية',
    'زكريا حمامة', 'زياد باتل', 'سامي الحسن', 'سامي الدوسري', 'سعد السبيعي',
    'سعود الفايز', 'سعيد الخطيب', 'سلمان العتيبي', 'سليمان العلوان', 'سيد رمضان',
    'سيد متولي عبد العال', 'شيرزاد عبد الرحمن طاهر', 'صابر عبد الحكم', 'صالح الهبدان', 'صالح الصاهود',
    'صلاح الهاشم', 'طارق إبراهيم', 'طارق محمد', 'عادل المسلم', 'عبد الباري محمد',
    'عبد الباسط هاشم', 'عبد الرحمن العوسي', 'عبد الرحمن الماجد', 'عبد الرحمن الشحات', 'عبد الرحيم النبولسي',
    'عبد العزيز الزهراني', 'عبد العزيز العسيري', 'عبد العزيز الكرعاني', 'عبد الغني عبد الله', 'عبد الله البريمي',
    'عبد الله البعيجان', 'عبد الله الكندري', 'عبد الله الموسى', 'عبد الله غيلان', 'عبد الله فهمي',
    'عبد المحسن الحارثي', 'عبد المحسن العبيكان', 'عبد الولي الأركاني', 'عبيدة موفق', 'عثمان الأنصاري',
    'عدنان السرساوي', 'عزيز عليلي', 'علاء المزجاجي', 'علي أبو هاشم', 'علي الحذيفي',
    'علي السويس', 'علي حجاج السويسي', 'عماد المنصري', 'عمر الدريويز', 'عمر الضحيان',
    'عمران محمد', 'عيسى العجمي', 'غسان الشوربجي', 'فؤاد الخامري', 'فهد العتيبي',
    'فهد الكندري', 'فواز الكعبي', 'فيصل الرشود', 'كمال المروش', 'لافي العوني',
    'ماجد العنزي', 'مالك شيبة الحمد', 'ماهر شخاشيرو', 'محمد البراك', 'محمد الحافظ',
    'محمد الحسن بوصو', 'محمد الزبيدي', 'محمد السعيد', 'محمد الطيب حمدان', 'محمد العريفي',
    'محمد الغزالي', 'محمد الفقي', 'محمد الكنتاوي', 'محمد المنشد', 'محمد حسان',
    'محمد سليمان باتل', 'محمد صالح', 'محمد طه الجنيد', 'محمد عبد الحكيم سعيد العبد الله', 'محمد عثمان خان',
    'محمد محمود الطبلاوي', 'محمود الرفاعي', 'محمود الشيمي', 'مروان العكري', 'مشاري العفاسي',
    'مصطفى رعد العزاوي', 'مصطفى غربي', 'معاذ الدويك', 'معتز آقائي', 'معمر الأندونيسي',
    'ممدوح عامر', 'منصور الزهراني', 'موسى بلال', 'ناصر العبيد', 'ناصر الماجد',
    'نبيل العوضي', 'نعمة الحسان', 'هيثم الجدعاني', 'هيثم الدخين', 'وحيد ظفر قاسمي',
    'وليد الدليمي', 'وليد النائحي', 'ياسر الفيلكاوي', 'ياسر القرشي', 'ياسر المزروعي',
    'ياسر سلامة', 'يوسف الشويعي', 'يوسف العيدروس', 'يوسف القرضاوي', 'يوسف كالو علي',
    'يوسف معاطي', 'يوسف نوح أحمد', 'أبو بكر الظبي', 'أحمد الحذيفي', 'أحمد العبيد',
    'أحمد العجمي', 'أحمد المعصراوي', 'أحمد النفيس', 'أحمد حمادي', 'أحمد سعيد مندور',
    'أحمد سليمان', 'أحمد عبد الرازق', 'أحمد عيسى المعصراوي', 'أسامة الصافي', 'إسلام فكري',
    'إسماعيل النوري', 'أنس العمادي', 'أنس الميمان', 'أيمن الديب', 'أيمن سويد',
    'باسم السندي', 'بدر العلي', 'بلال دربالي', 'جابر عبد الحميد', 'جمال الدين الزيلعي',
    'حازم سيف', 'حسام خوجة', 'حسن الدغريري', 'حسين الجفري', 'حمزة الفار',
    'خالد الغامدي', 'خليل ديديه', 'رامي الدعيس', 'رضوان المنيعي', 'سالم الرويلي',
    'سامي العسيري', 'سعد التوم', 'إبراهيم الجرمي', 'إبراهيم كشيدان', 'أحمد بن طالب حميد',
    'أحمد خضر الطرابلسي', 'أحمد سليمان السعدني', 'أبو الحسن الكردي', 'أبو بكر دكوري'
  ];

  function priorityRank(name) {
    const n = normalizeAr(name).replace(/\s+بن\s+/g, ' ').replace(/ /g, '');
    for (let i = 0; i < PRIORITY_RECITERS.length; i++) {
      const p = normalizeAr(PRIORITY_RECITERS[i]).replace(/\s+بن\s+/g, ' ').replace(/ /g, '');
      if (n === p || n.includes(p) || p.includes(n)) return i;
    }
    // Check shorter distinctive surname + first name match for classic reciters
    const toks = normalizeAr(name).split(' ').filter((w) => w.length > 2 && w !== 'الشيخ' && w !== 'بن');
    if (toks.length >= 2) {
      for (let i = 0; i < PRIORITY_RECITERS.length; i++) {
        const pt = normalizeAr(PRIORITY_RECITERS[i]).split(' ').filter((w) => w.length > 2 && w !== 'الشيخ' && w !== 'بن');
        if (pt.length >= 2 && toks[0] === pt[0] && toks[toks.length - 1] === pt[pt.length - 1]) return i;
      }
    }
    return 9999;
  }

  const FALLBACK_SURAHS = [
    { number: 1, name: 'الفاتحة', numberOfAyahs: 7 }, { number: 2, name: 'البقرة', numberOfAyahs: 286 },
    { number: 3, name: 'آل عمران', numberOfAyahs: 200 }, { number: 18, name: 'الكهف', numberOfAyahs: 110 },
    { number: 19, name: 'مريم', numberOfAyahs: 98 }, { number: 36, name: 'يس', numberOfAyahs: 83 },
    { number: 55, name: 'الرحمن', numberOfAyahs: 78 }, { number: 56, name: 'الواقعة', numberOfAyahs: 96 },
    { number: 67, name: 'الملك', numberOfAyahs: 30 }, { number: 112, name: 'الإخلاص', numberOfAyahs: 4 },
    { number: 113, name: 'الفلق', numberOfAyahs: 5 }, { number: 114, name: 'الناس', numberOfAyahs: 6 }
  ];

  const FALLBACK_RADIOS = [
    { id: 'r_cairo', name: 'إذاعة القرآن الكريم — القاهرة', url: 'https://stream.radiojar.com/8s5u5tpdtwzuv', country: 'مصر', category: 'live' },
    { id: 'r_saudi', name: 'إذاعة القرآن الكريم — السعودية', url: 'https://n12.radiojar.com/0tpy1h0kxtzuv', country: 'السعودية', category: 'live' },
    { id: 'r_mix', name: 'الإذاعة العامة — متنوعة لمختلف القراء', url: 'https://qurango.net/radio/mix', country: 'بث مباشر 24/7', category: 'live' },
    { id: 'r_tarateel', name: 'إذاعة تراتيل قصيرة', url: 'https://backup.qurango.net/radio/tarateel', country: 'مباشر', category: 'live' },
    { id: 'r_minsh', name: 'إذاعة محمد صديق المنشاوي', url: 'https://backup.qurango.net/radio/mohammed_siddiq_alminshawi', country: 'مصر', category: 'live' },
    { id: 'r_husary', name: 'إذاعة محمود خليل الحصري', url: 'https://backup.qurango.net/radio/mahmoud_khalil_alhussary', country: 'مصر', category: 'live' },
    { id: 'r_basit', name: 'إذاعة عبد الباسط عبد الصمد', url: 'https://backup.qurango.net/radio/abdulbasit_abdulsamad', country: 'مصر', category: 'live' },
    { id: 'r_afasy', name: 'إذاعة مشاري العفاسي', url: 'https://backup.qurango.net/radio/mishary_alafasi', country: 'الكويت', category: 'live' },
    { id: 'r_maher', name: 'إذاعة ماهر المعيقلي', url: 'https://backup.qurango.net/radio/maher', country: 'السعودية', category: 'live' },
    { id: 'r_yasser', name: 'إذاعة ياسر الدوسري', url: 'https://backup.qurango.net/radio/yasser_aldosari', country: 'السعودية', category: 'live' },
    { id: 'r_sudais', name: 'إذاعة عبد الرحمن السديس', url: 'https://backup.qurango.net/radio/abdulrahman_alsudaes', country: 'السعودية', category: 'live' },
    { id: 'r_shuraim', name: 'إذاعة سعود الشريم', url: 'https://backup.qurango.net/radio/saud_alshuraim', country: 'السعودية', category: 'live' },
    { id: 'r_ghamdi', name: 'إذاعة سعد الغامدي', url: 'https://backup.qurango.net/radio/saad_alghamdi', country: 'السعودية', category: 'live' },
    { id: 'r_qatami', name: 'إذاعة ناصر القطامي', url: 'https://backup.qurango.net/radio/nasser_alqatami', country: 'السعودية', category: 'live' },
    { id: 'r_ajamy', name: 'إذاعة أحمد العجمي', url: 'https://backup.qurango.net/radio/ahmad_alajmy', country: 'السعودية', category: 'live' },
    { id: 'r_abkar', name: 'إذاعة إدريس أبكر', url: 'https://backup.qurango.net/radio/idrees_abkr', country: 'اليمن', category: 'live' },
    { id: 'r_fares', name: 'إذاعة فارس عباد', url: 'https://backup.qurango.net/radio/fares_abbad', country: 'اليمن', category: 'live' },
    { id: 'r_ayyub', name: 'إذاعة محمد أيوب', url: 'https://backup.qurango.net/radio/mohammed_ayyub', country: 'السعودية', category: 'live' },
    { id: 'r_bandar', name: 'إذاعة بندر بليلة', url: 'https://qurango.net/radio/bandar_balilah', country: 'السعودية', category: 'live' },
    { id: 'r_tawfeeq', name: 'إذاعة توفيق الصايغ', url: 'https://qurango.net/radio/tawfeeq_assayegh', country: 'مباشر', category: 'live' },
    { id: 'r_alzain', name: 'إذاعة الزين محمد أحمد', url: 'https://qurango.net/radio/alzain_mohammad_ahmad', country: 'السودان', category: 'live' },
    { id: 'r_alkoshi', name: 'إذاعة العيون الكوشي — ورش', url: 'https://qurango.net/radio/aloyoon_alkoshi', country: 'المغرب', category: 'live' },
    { id: 'r_dokali', name: 'إذاعة الدوكالي محمد العالم — قالون', url: 'https://qurango.net/radio/addokali_mohammad_alalim', country: 'ليبيا', category: 'live' },
    { id: 'r_fateh', name: 'إذاعة الفاتح الزبير — الدوري', url: 'https://qurango.net/radio/alfateh_alzubair', country: 'السودان', category: 'live' },
    { id: 'r_yassen', name: 'إذاعة القارئ ياسين — ورش', url: 'https://qurango.net/radio/alqaria_yassen', country: 'الجزائر', category: 'live' },
    { id: 'r_trabulsi', name: 'إذاعة أحمد الطرابلسي', url: 'https://qurango.net/radio/ahmed_altrabulsi', country: 'مباشر', category: 'live' },
    { id: 'r_amer', name: 'إذاعة أحمد عامر', url: 'https://qurango.net/radio/ahmed_amer', country: 'مصر', category: 'live' },
    { id: 'r_alaqmi', name: 'إذاعة أكرم العلاقمي', url: 'https://qurango.net/radio/akram_alalaqmi', country: 'مباشر', category: 'live' },
    { id: 'r_sakeenah', name: 'إذاعة السكينة — تلاوات هادئة', url: 'https://qurango.net/radio/sakeenah', country: 'تلاوات هادئة', category: 'special' },
    { id: 'r_albaqarah', name: 'إذاعة سورة البقرة — لعدة قراء', url: 'https://qurango.net/radio/albaqarah', country: 'منوعات', category: 'special' },
    { id: 'r_tafseer', name: 'إذاعة التفسير', url: 'https://qurango.net/radio/tafseer', country: 'تفسير', category: 'special' },
    { id: 'r_mukhtasar', name: 'إذاعة المختصر في التفسير', url: 'https://qurango.net/radio/mukhtasartafsir', country: 'تفسير', category: 'special' },
    { id: 'r_sabah', name: 'إذاعة أذكار الصباح', url: 'https://qurango.net/radio/athkar_sabah', country: 'أذكار', category: 'special' },
    { id: 'r_masa', name: 'إذاعة أذكار المساء', url: 'https://qurango.net/radio/athkar_masa', country: 'أذكار', category: 'special' },
    { id: 'r_roqiah', name: 'إذاعة الرقية الشرعية', url: 'https://qurango.net/radio/roqiah', country: 'الرقية الشرعية', category: 'special' },
    { id: 'r_eid', name: 'إذاعة تكبيرات العيد', url: 'https://qurango.net/radio/eid', country: 'منوعات', category: 'special' }
  ];

  const MIXES = [
    { id: 'mix_fajr', title: 'تلاوات الفجر', desc: 'سور قصيرة وخاشعة لبدء يومك', surahs: [36, 55, 67, 56, 78, 87], reciterId: 'yasser' },
    { id: 'mix_sleep', title: 'قبل النوم', desc: 'سكينة وهدوء للقلب قبل النوم', surahs: [67, 56, 18, 112, 113, 114], reciterId: 'maher' },
    { id: 'mix_jumua', title: 'سورة الكهف والجمعة', desc: 'أشهر تلاوات يوم الجمعة', surahs: [18, 19, 1, 87, 88], reciterId: 'alafasy' },
    { id: 'mix_haram', title: 'تلاوات الحرمين', desc: 'أجواء مكة والمدينة بصوت الأئمة', surahs: [1, 2, 3, 55, 67], reciterId: 'sudais' },
    { id: 'mix_egypt', title: 'مدرسة مصر الخالدة', desc: 'روائع الحصري والمنشاوي وعبد الباسط', surahs: [1, 12, 19, 36, 55], reciterId: 'minshawi' },
    { id: 'mix_short', title: 'جزء عمّ المختار', desc: 'سور قصيرة للمراجعة والحفظ', surahs: [78, 93, 94, 97, 108, 112, 113, 114], reciterId: 'husary' }
  ];

  const audio = new Audio();
  audio.preload = 'metadata';

  let reciters = [...FALLBACK_RECITERS];
  let radios = [...FALLBACK_RADIOS];
  let surahs = [...FALLBACK_SURAHS];
  let photoCache = readJson(PHOTOS_CACHE_KEY, {});

  let radiosVisibleCount = 50;
  let radioFilter = 'all'; // 'all' | 'live' | 'stream' | 'special'

  function normalizeAr(str) {
    return String(str || '')
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function matchesQuery(text, q) {
    const nq = normalizeAr(q);
    if (!nq) return true;
    const nt = normalizeAr(text);
    const words = nq.split(' ').filter(Boolean);
    return words.every((w) => nt.includes(w)) || nt.replace(/ /g, '').includes(nq.replace(/ /g, ''));
  }

  function buildContinuousStations(list) {
    return list
      .filter((rec) => rec && rec.server)
      .map((rec) => ({
        id: 'st_' + rec.id,
        name: rec.name.startsWith('إذاعة') ? rec.name : `إذاعة ${rec.name}`,
        country: rec.riwayah || rec.country || 'تلاوات متواصلة',
        category: 'stream',
        kind: 'stream',
        reciter: rec
      }));
  }

  let activeView = 'home'; // 'home' | 'reciter' | 'radios' | 'library' | 'mix' | 'playlist'
  let homeChip = 'all';
  let libFilter = 'all';
  let selectedReciter = reciters[0];
  let selectedMix = MIXES[0];
  let selectedPlaylistId = null;
  let currentTrack = { type: 'surah', reciter: reciters[0], surah: surahs[0], url: '' };
  let isShuffle = false;
  let isRepeat = false;
  let speedIdx = 0;
  const SPEEDS = [1, 1.25, 1.5, 1.75, 2];
  let sleepTimer = null;

  function readJson(k, fb) { try { return JSON.parse(localStorage.getItem(k) || JSON.stringify(fb)); } catch { return fb; } }
  function writeJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  function toast(msg) {
    if (window.KonApp && typeof window.KonApp.showToast === 'function') window.KonApp.showToast(msg);
  }
  function fmt(s) {
    if (!isFinite(s) || s < 0) return '0:00';
    return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  }
  function pad3(n) { return String(n).padStart(3, '0'); }
  function getFavSurahs() { return readJson(FAV_SURAHS_KEY, []); }
  function getFavReciters() { return readJson(FAV_RECITERS_KEY, []); }
  function getPlaylists() { return readJson(PLAYLISTS_KEY, []); }
  function savePlaylists(list) { writeJson(PLAYLISTS_KEY, list); }
  function trackKey(recId, surahNum) { return `${recId}__${surahNum}`; }
  function isLiked() {
    if (currentTrack.type !== 'surah') return false;
    return getFavSurahs().includes(trackKey(currentTrack.reciter.id, currentTrack.surah.number));
  }
  function escAttr(str) {
    return String(str || '').replace(/"/g, '&quot;');
  }

  function avatarHtml(reciter, shapeClass = 'round', fallbackChar = '', sizeStyle = '') {
    const label = fallbackChar || (reciter && reciter.name ? reciter.name.trim()[0] : 'ق');
    const url = reciter ? (photoCache[reciter.name] || photoCache[reciter.wiki] || '') : '';
    const imgTag = url
      ? `<img src="${escAttr(url)}" alt="${escAttr(reciter.name)}" loading="lazy" referrerpolicy="no-referrer" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 20%;border-radius:inherit;" onerror="this.remove()" />`
      : '';
    return `<div class="kl-avatar ${shapeClass}" style="position:relative;overflow:hidden;display:grid;place-items:center;${sizeStyle}"><span>${label}</span>${imgTag}</div>`;
  }

  // جلب صور القراء الحقيقية بدفعات ≤ 40 من ويكيبيديا العربية (صفر أخطاء 404)
  let loadingPhotos = false;
  async function loadReciterPhotos(listToLoad) {
    if (loadingPhotos) return;
    const allTargets = (listToLoad || reciters.slice(0, recitersVisibleCount))
      .filter((r) => photoCache[r.name] === undefined);
    if (!allTargets.length) return;
    loadingPhotos = true;
    let updated = false;
    try {
      for (let i = 0; i < allTargets.length; i += 40) {
        const targets = allTargets.slice(i, i + 40);
        const titlesParam = targets.map((r) => r.wiki || r.name).join('|');
        const url = `https://ar.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(titlesParam)}&prop=pageimages&piprop=thumbnail&pithumbsize=320&redirects=1&format=json&origin=*`;
        const res = await fetch(url);
        if (!res.ok) continue;
        const data = await res.json();
        const pages = (data && data.query && data.query.pages) ? Object.values(data.query.pages) : [];
        const byTitle = {};
        pages.forEach((p) => {
          if (p && p.title && p.thumbnail && p.thumbnail.source) {
            byTitle[p.title.trim()] = p.thumbnail.source;
          }
        });
        const redirects = (data && data.query && Array.isArray(data.query.redirects)) ? data.query.redirects : [];
        const redirectMap = {};
        redirects.forEach((rd) => { redirectMap[rd.from.trim()] = rd.to.trim(); });

        targets.forEach((r) => {
          const key = (r.wiki || r.name).trim();
          const resolved = redirectMap[key] || key;
          const imgSrc = byTitle[resolved] || byTitle[key] || '';
          photoCache[r.name] = imgSrc;
          if (imgSrc) updated = true;
        });
      }
      writeJson(PHOTOS_CACHE_KEY, photoCache);
      if (updated) {
        renderSidebar();
        renderMain();
        syncPlayerUI();
      }
    } catch {}
    loadingPhotos = false;
  }

  // نافذة إضافة سورة إلى قائمة تشغيل شخصية
  function openAddToPlaylistModal(reciter, surah) {
    let backdrop = document.getElementById('klPlModal');
    if (backdrop) backdrop.remove();
    backdrop = document.createElement('div');
    backdrop.id = 'klPlModal';
    backdrop.className = 'kl-modal-backdrop';
    const pls = getPlaylists();
    backdrop.innerHTML = `
      <div class="kl-modal-card" role="dialog" aria-modal="true">
        <div class="kl-modal-head">
          <h4>إضافة «سورة ${surah.name}» لقائمة</h4>
          <button type="button" class="kl-outline-btn" id="klPlCloseBtn">إغلاق</button>
        </div>
        <div style="display:flex; gap:0.45rem;">
          <input type="text" id="klNewPlQuickInp" placeholder="اسم قائمة جديدة..." style="flex:1;padding:0.5rem 0.7rem;border-radius:10px;border:1px solid var(--border-color);background:var(--bg-surface);color:var(--text-main);" />
          <button type="button" class="kl-outline-btn active" id="klNewPlQuickBtn">إنشاء</button>
        </div>
        ${pls.length ? pls.map((p) => `
          <button type="button" class="kl-pl-choice" data-addplid="${p.id}">
            <span>♫ ${p.name}</span>
            <span style="font-size:0.75rem;color:var(--text-muted);">${(p.items || []).length} سورة</span>
          </button>`).join('') : '<p style="margin:0;font-size:0.84rem;color:var(--text-muted);">أنشئ أول قائمة تشغيل لك بالأعلى.</p>'}
      </div>
    `;
    document.body.appendChild(backdrop);

    const close = () => backdrop.remove();
    backdrop.querySelector('#klPlCloseBtn').onclick = close;
    backdrop.onclick = (e) => { if (e.target === backdrop) close(); };

    backdrop.querySelector('#klNewPlQuickBtn').onclick = () => {
      const name = backdrop.querySelector('#klNewPlQuickInp').value.trim();
      if (!name) return toast('أدخل اسم القائمة');
      const list = getPlaylists();
      const newPl = { id: 'pl_' + Date.now(), name, items: [{ reciterId: reciter.id, surahNum: surah.number }] };
      list.unshift(newPl);
      savePlaylists(list);
      renderSidebar();
      close();
      toast(`تم إنشاء «${name}» وإضافة السورة ✓`);
    };

    backdrop.querySelectorAll('[data-addplid]').forEach((btn) => {
      btn.onclick = () => {
        const list = getPlaylists();
        const pl = list.find((x) => x.id === btn.dataset.addplid);
        if (!pl) return;
        pl.items = pl.items || [];
        const exists = pl.items.some((it) => it.reciterId === reciter.id && Number(it.surahNum) === Number(surah.number));
        if (!exists) pl.items.push({ reciterId: reciter.id, surahNum: surah.number });
        savePlaylists(list);
        renderSidebar();
        close();
        toast(exists ? 'السورة موجودة بالفعل في القائمة' : `أُضيفت إلى «${pl.name}» ✓`);
      };
    });
  }

  function promptCreatePlaylist() {
    let backdrop = document.getElementById('klCreatePlModal');
    if (backdrop) backdrop.remove();
    backdrop = document.createElement('div');
    backdrop.id = 'klCreatePlModal';
    backdrop.className = 'kl-modal-backdrop';
    backdrop.innerHTML = `
      <div class="kl-modal-card" role="dialog" aria-modal="true">
        <div class="kl-modal-head">
          <h4>إنشاء قائمة تشغيل جديدة</h4>
          <button type="button" class="kl-outline-btn" id="klCpClose">إغلاق</button>
        </div>
        <input type="text" id="klCpName" placeholder="مثال: تلاوات السكينة، مراجعة الصباح..." style="width:100%;padding:0.62rem 0.8rem;border-radius:12px;border:1px solid var(--border-color);background:var(--bg-surface);color:var(--text-main);" />
        <button type="button" class="kl-outline-btn active" id="klCpSave" style="padding:0.65rem;">إنشاء القائمة</button>
      </div>
    `;
    document.body.appendChild(backdrop);
    const close = () => backdrop.remove();
    backdrop.querySelector('#klCpClose').onclick = close;
    backdrop.onclick = (e) => { if (e.target === backdrop) close(); };
    backdrop.querySelector('#klCpSave').onclick = () => {
      const name = backdrop.querySelector('#klCpName').value.trim();
      if (!name) return toast('اكتب اسم القائمة أولاً');
      const pls = getPlaylists();
      const created = { id: 'pl_' + Date.now(), name, items: [] };
      pls.unshift(created);
      savePlaylists(pls);
      selectedPlaylistId = created.id;
      activeView = 'playlist';
      close();
      renderSidebar();
      renderMain();
      toast(`تم إنشاء قائمة «${name}» ✓`);
    };
  }

  // بناء الهيكل الأساسي
  container.innerHTML = `
    <div class="kl-shell">
      <header class="kl-topbar">
        <div class="kl-top-right">
          <button type="button" class="kl-home-btn" id="klAppHomeBtn">🏠 الرئيسية</button>
          <button type="button" class="kl-home-btn" id="klListenHomeBtn">استمع للقرآن</button>
          <button type="button" class="kl-home-btn" id="klTopRadiosBtn">📻 الإذاعات</button>
          <button type="button" class="kl-home-btn" id="klTopFavBtn">♥ المفضلة</button>
        </div>
        <div class="kl-search-box">
          <span>🔍</span>
          <input type="search" id="klSearchInp" placeholder="ابحث عن قارئ أو سورة أو إذاعة..." />
        </div>
      </header>

      <aside class="kl-panel kl-sidebar">
        <div class="kl-lib-head">
          <h3>مكتبتك</h3>
          <button type="button" class="kl-plus-btn" id="klCreatePlBtn" title="إنشاء قائمة جديدة">+</button>
        </div>
        <div class="kl-chips">
          <button type="button" class="kl-chip active" data-klfilt="all">الكل</button>
          <button type="button" class="kl-chip" data-klfilt="playlists">القوائم</button>
          <button type="button" class="kl-chip" data-klfilt="reciters">القراء</button>
        </div>
        <div class="kl-lib-list" id="klSidebarList"></div>
      </aside>

      <section class="kl-panel kl-main" id="klMain"></section>

      <aside class="kl-panel kl-npanel">
        <div style="font-size:0.84rem; font-weight:800; color:var(--text-muted);">يُشغَّل الآن</div>
        <div id="klNpArtWrap"></div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
          <div style="min-width:0;">
            <strong id="klNpTitle" style="display:block; font-size:1.05rem;">سورة الفاتحة</strong>
            <span id="klNpArtist" style="font-size:0.82rem; color:var(--text-muted);">اختر قارئاً للبدء</span>
          </div>
          <button type="button" class="kl-heart-btn" id="klNpHeart">♡</button>
        </div>
        <div class="kl-info-card">
          <h5>عن القارئ</h5>
          <p id="klNpBio">تلاوات صوتية نقية متواصلة أثناء تنقلك داخل تطبيق كن مع الله.</p>
        </div>
        <div class="kl-info-card">
          <h5>التالي في القائمة</h5>
          <p id="klNpNext">اضغط تشغيل على أي سورة لبدء المتابعة التلقائية.</p>
        </div>
      </aside>
    </div>
  `;

  // المشغل السفلي والكامل على مستوى body كي لا يتوقف الصوت أبداً عند التنقل
  let playerBar = document.getElementById('klPlayerBar');
  if (!playerBar) {
    playerBar = document.createElement('div');
    playerBar.id = 'klPlayerBar';
    playerBar.className = 'kl-player-bar';
    playerBar.hidden = true;
    playerBar.innerHTML = `
      <div class="kl-pl-info" id="klBarOpenFull">
        <div id="klBarArtWrap"></div>
        <div class="kl-pl-text">
          <strong id="klBarTitle">سورة الفاتحة</strong>
          <span id="klBarArtist">اختر قارئاً للبدء</span>
        </div>
        <button type="button" class="kl-heart-btn" id="klBarHeart">♡</button>
      </div>
      <div class="kl-pl-center">
        <div class="kl-pl-btns">
          <button type="button" class="kl-ctrl" id="klBarShuffle" title="عشوائي">⇄</button>
          <button type="button" class="kl-ctrl" id="klBarNext" title="التالية">⏮</button>
          <button type="button" class="kl-play-main" id="klBarPlay">▶</button>
          <button type="button" class="kl-ctrl" id="klBarPrev" title="السابقة">⏭</button>
          <button type="button" class="kl-ctrl" id="klBarRepeat" title="تكرار">↻</button>
        </div>
        <div class="kl-scrub">
          <span id="klBarCur">0:00</span>
          <input type="range" class="kl-range" id="klBarSeek" min="0" max="100" value="0" />
          <span id="klBarDur">0:00</span>
        </div>
      </div>
      <div class="kl-pl-right">
        <button type="button" class="kl-speed-pill" id="klBarSpeed">1x</button>
        <button type="button" class="kl-ctrl" id="klBarSleep" title="مؤقت النوم">🌙</button>
        <input type="range" class="kl-range" id="klBarVol" min="0" max="1" step="0.02" value="0.9" style="max-width:84px;" />
        <button type="button" class="kl-ctrl" id="klBarExpand" title="تكبير">⤢</button>
      </div>
    `;
    document.body.appendChild(playerBar);
  }

  let fullPlayer = document.getElementById('klFullPlayer');
  if (!fullPlayer) {
    fullPlayer = document.createElement('div');
    fullPlayer.id = 'klFullPlayer';
    fullPlayer.className = 'kl-full-player';
    fullPlayer.innerHTML = `
      <div class="kl-fp-top">
        <button type="button" class="kl-ctrl" id="klFpClose" style="font-size:1.5rem;">⌄</button>
        <span>يُشغَّل الآن</span>
        <button type="button" class="kl-ctrl" id="klFpSleep">🌙</button>
      </div>
      <div id="klFpArtWrap" style="display:flex; justify-content:center;"></div>
      <div class="kl-fp-meta">
        <div>
          <h2 id="klFpTitle">سورة الفاتحة</h2>
          <p id="klFpArtist">مشاري راشد العفاسي</p>
        </div>
        <button type="button" class="kl-heart-btn" id="klFpHeart" style="font-size:1.45rem;">♡</button>
      </div>
      <div class="kl-fp-controls">
        <div class="kl-scrub" style="max-width:none;">
          <span id="klFpCur">0:00</span>
          <input type="range" class="kl-range" id="klFpSeek" min="0" max="100" value="0" />
          <span id="klFpDur">0:00</span>
        </div>
        <div class="kl-fp-btns">
          <button type="button" class="kl-ctrl" id="klFpShuffle">⇄</button>
          <button type="button" class="kl-ctrl" id="klFpNext" style="font-size:1.4rem;">⏮</button>
          <button type="button" class="kl-fp-play" id="klFpPlay">▶</button>
          <button type="button" class="kl-ctrl" id="klFpPrev" style="font-size:1.4rem;">⏭</button>
          <button type="button" class="kl-ctrl" id="klFpRepeat">↻</button>
        </div>
        <div style="display:flex; justify-content:space-around; gap:0.5rem;">
          <button type="button" class="kl-speed-pill" id="klFpSpeed">السرعة: 1x</button>
          <a class="kl-outline-btn" id="klFpDownload" href="#" target="_blank" rel="noopener" style="text-decoration:none;">⬇ تحميل السورة</a>
        </div>
      </div>
    `;
    document.body.appendChild(fullPlayer);
  }

  function updateBarVisibility() {
    const inListen = !container.hidden;
    const hasActiveAudio = !audio.paused || Boolean(audio.src && audio.currentTime > 0);
    playerBar.hidden = !(inListen || hasActiveAudio);
  }
  const obs = new MutationObserver(updateBarVisibility);
  obs.observe(container, { attributes: true, attributeFilter: ['hidden'] });

  function toggleLike(reciter, surah) {
    const key = trackKey(reciter.id, surah.number);
    const list = getFavSurahs();
    const idx = list.indexOf(key);
    if (idx >= 0) { list.splice(idx, 1); toast('أُزيلت من المفضلة'); }
    else { list.unshift(key); toast('أُضيفت للمفضلة ♥'); }
    writeJson(FAV_SURAHS_KEY, list);
    syncPlayerUI();
    renderSidebar();
  }

  function playSurah(reciter, surah) {
    if (!reciter || !surah || !reciter.server) return;
    const base = reciter.server.endsWith('/') ? reciter.server : reciter.server + '/';
    const url = `${base}${pad3(surah.number)}.mp3`;
    currentTrack = { type: 'surah', reciter, surah, url };
    audio.src = url;
    audio.playbackRate = SPEEDS[speedIdx];
    audio.play().catch(() => toast('تعذر تشغيل التلاوة — تحقق من الاتصال'));
    writeJson(LAST_KEY, { reciterId: reciter.id, surahNum: surah.number, rName: reciter.name, sName: surah.name });
    updateBarVisibility();
    syncMediaSession();
    syncPlayerUI();
    if (activeView === 'reciter' || activeView === 'mix' || activeView === 'playlist' || activeView === 'library') renderMain();
  }

  function playRadio(rad) {
    if (!rad) return;
    if (rad.kind === 'stream' && rad.reciter && rad.reciter.server) {
      playSurah(rad.reciter, surahs[0]);
      toast(`تم تشغيل ${rad.name} (متواصلة)`);
      return;
    }
    if (!rad.url) return;
    currentTrack = { type: 'radio', radio: rad, url: rad.url };
    audio.src = rad.url;
    audio.playbackRate = 1;
    audio.play().catch(() => toast('تعذر تشغيل هذه الإذاعة الآن — جرّب محطة أخرى'));
    updateBarVisibility();
    syncMediaSession();
    syncPlayerUI();
    if (activeView === 'radios' || activeView === 'home') renderMain();
  }

  function nextSurah() {
    if (currentTrack.type !== 'surah') return;
    const next = isShuffle
      ? surahs[Math.floor(Math.random() * surahs.length)]
      : surahs[(surahs.findIndex((s) => s.number === currentTrack.surah.number) + 1) % surahs.length];
    playSurah(currentTrack.reciter, next);
  }

  function prevSurah() {
    if (currentTrack.type !== 'surah') return;
    const idx = surahs.findIndex((s) => s.number === currentTrack.surah.number);
    playSurah(currentTrack.reciter, surahs[(idx - 1 + surahs.length) % surahs.length]);
  }

  function togglePlay() {
    if (!audio.src) { playSurah(reciters[0], surahs[0]); return; }
    if (audio.paused) audio.play().catch(() => toast('اختر سورة للتشغيل'));
    else audio.pause();
  }

  function syncMediaSession() {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.type === 'radio' ? currentTrack.radio.name : `سورة ${currentTrack.surah.name}`,
      artist: currentTrack.type === 'radio' ? 'بث مباشر' : currentTrack.reciter.name,
      album: 'كن مع الله'
    });
    navigator.mediaSession.setActionHandler('play', () => audio.play());
    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
    navigator.mediaSession.setActionHandler('nexttrack', nextSurah);
    navigator.mediaSession.setActionHandler('previoustrack', prevSurah);
  }

  function syncPlayerUI() {
    const isRadio = currentTrack.type === 'radio';
    const title = isRadio ? currentTrack.radio.name : `سورة ${currentTrack.surah.name}`;
    const artist = isRadio ? `بث مباشر ${currentTrack.radio.country ? '• ' + currentTrack.radio.country : ''}` : currentTrack.reciter.name;
    const liked = isLiked();
    const icon = audio.paused ? '▶' : '⏸';

    ['klNpTitle', 'klBarTitle', 'klFpTitle'].forEach((id) => { const el = document.getElementById(id); if (el) el.textContent = title; });
    ['klNpArtist', 'klBarArtist', 'klFpArtist'].forEach((id) => { const el = document.getElementById(id); if (el) el.textContent = artist; });
    ['klBarPlay', 'klFpPlay'].forEach((id) => { const el = document.getElementById(id); if (el) el.textContent = icon; });
    ['klNpHeart', 'klBarHeart', 'klFpHeart'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) { el.textContent = liked ? '♥' : '♡'; el.classList.toggle('liked', liked); el.hidden = isRadio; }
    });

    const npArt = document.getElementById('klNpArtWrap');
    if (npArt) npArt.innerHTML = isRadio ? '<div class="kl-avatar sq" style="width:100%;aspect-ratio:1/1;font-size:3rem;">📻</div>' : avatarHtml(currentTrack.reciter, 'sq', `﴿${currentTrack.surah.number}﴾`, 'width:100%;aspect-ratio:1/1;font-size:3rem;');
    const barArt = document.getElementById('klBarArtWrap');
    if (barArt) barArt.innerHTML = isRadio ? '<div class="kl-avatar sq" style="width:46px;height:46px;">📻</div>' : avatarHtml(currentTrack.reciter, 'sq', `﴿${currentTrack.surah.number}﴾`, 'width:46px;height:46px;');
    const fpArt = document.getElementById('klFpArtWrap');
    if (fpArt) fpArt.innerHTML = isRadio ? '<div class="kl-avatar sq kl-fp-art">📻</div>' : avatarHtml(currentTrack.reciter, 'sq kl-fp-art', `﴿${currentTrack.surah.number}﴾`);

    const bio = document.getElementById('klNpBio');
    if (bio) bio.textContent = isRadio ? 'بث قرآني مباشر على مدار الساعة.' : (currentTrack.reciter.bio || `${currentTrack.reciter.name} — ${currentTrack.reciter.riwayah || 'حفص عن عاصم'}`);
    const nxt = document.getElementById('klNpNext');
    if (nxt) {
      if (isRadio) nxt.textContent = 'البث المباشر يعمل بدون قائمة انتظار.';
      else {
        const idx = surahs.findIndex((s) => s.number === currentTrack.surah.number);
        const ns = surahs[(idx + 1) % surahs.length];
        nxt.textContent = `التالي: سورة ${ns.name} — ${currentTrack.reciter.name}`;
      }
    }
    const dl = document.getElementById('klFpDownload');
    if (dl) { dl.href = isRadio ? '#' : currentTrack.url; dl.style.display = isRadio ? 'none' : 'inline-flex'; }
    const bSh = document.getElementById('klBarShuffle'); if (bSh) bSh.classList.toggle('active', isShuffle);
    const fSh = document.getElementById('klFpShuffle'); if (fSh) fSh.classList.toggle('active', isShuffle);
    const bRp = document.getElementById('klBarRepeat'); if (bRp) bRp.classList.toggle('active', isRepeat);
    const fRp = document.getElementById('klFpRepeat'); if (fRp) fRp.classList.toggle('active', isRepeat);
  }

  audio.addEventListener('play', () => { syncPlayerUI(); updateBarVisibility(); });
  audio.addEventListener('pause', syncPlayerUI);
  audio.addEventListener('ended', () => {
    if (currentTrack.type === 'radio') return;
    if (isRepeat) { audio.currentTime = 0; audio.play(); } else nextSurah();
  });
  audio.addEventListener('timeupdate', () => {
    if (!isFinite(audio.duration) || audio.duration <= 0) return;
    const pct = (audio.currentTime / audio.duration) * 100;
    const bs = document.getElementById('klBarSeek'); if (bs) bs.value = pct;
    const fs = document.getElementById('klFpSeek'); if (fs) fs.value = pct;
    const bc = document.getElementById('klBarCur'); if (bc) bc.textContent = fmt(audio.currentTime);
    const bd = document.getElementById('klBarDur'); if (bd) bd.textContent = fmt(audio.duration);
    const fc = document.getElementById('klFpCur'); if (fc) fc.textContent = fmt(audio.currentTime);
    const fd = document.getElementById('klFpDur'); if (fd) fd.textContent = fmt(audio.duration);
  });

  function renderSidebar() {
    const list = document.getElementById('klSidebarList');
    if (!list) return;
    const favRec = getFavReciters();
    let html = '';
    if (libFilter !== 'reciters') {
      html += `
        <button type="button" class="kl-lib-item ${activeView === 'library' ? 'active' : ''}" data-kllibrary="fav">
          <div class="kl-avatar sq" style="width:42px;height:42px;">♥</div>
          <div class="kl-lib-meta"><strong>أعجبني (المفضلة)</strong><span>${getFavSurahs().length} سورة محفوظة</span></div>
        </button>
      `;
      getPlaylists().forEach((p) => {
        html += `
          <button type="button" class="kl-lib-item ${activeView === 'playlist' && selectedPlaylistId === p.id ? 'active' : ''}" data-klopenpl="${p.id}">
            <div class="kl-avatar sq" style="width:42px;height:42px;">♫</div>
            <div class="kl-lib-meta"><strong>${p.name}</strong><span>قائمة شخصية • ${(p.items || []).length}</span></div>
          </button>
        `;
      });
      MIXES.forEach((m) => {
        html += `
          <button type="button" class="kl-lib-item ${activeView === 'mix' && selectedMix.id === m.id ? 'active' : ''}" data-klmix="${m.id}">
            <div class="kl-avatar sq" style="width:42px;height:42px;">♪</div>
            <div class="kl-lib-meta"><strong>${m.title}</strong><span>${m.surahs.length} سور مختارة</span></div>
          </button>
        `;
      });
    }
    if (libFilter !== 'playlists') {
      const ordered = reciters.filter((r) => favRec.includes(r.id)).concat(reciters.filter((r) => !favRec.includes(r.id))).slice(0, 18);
      ordered.forEach((r) => {
        html += `
          <button type="button" class="kl-lib-item ${activeView === 'reciter' && selectedReciter.id === r.id ? 'active' : ''}" data-klrec="${r.id}">
            ${avatarHtml(r, 'round', '', 'width:42px;height:42px;')}
            <div class="kl-lib-meta"><strong>${r.name}</strong><span>${r.riwayah || 'حفص عن عاصم'}</span></div>
          </button>
        `;
      });
    }
    list.innerHTML = html;
    list.querySelectorAll('[data-klrec]').forEach((b) => {
      b.onclick = () => {
        const r = reciters.find((x) => x.id === b.dataset.klrec);
        if (r) { selectedReciter = r; activeView = 'reciter'; renderMain(); renderSidebar(); }
      };
    });
    list.querySelectorAll('[data-klmix]').forEach((b) => {
      b.onclick = () => {
        selectedMix = MIXES.find((x) => x.id === b.dataset.klmix) || MIXES[0];
        activeView = 'mix';
        renderMain();
        renderSidebar();
      };
    });
    list.querySelectorAll('[data-klopenpl]').forEach((b) => {
      b.onclick = () => {
        selectedPlaylistId = b.dataset.klopenpl;
        activeView = 'playlist';
        renderMain();
        renderSidebar();
      };
    });
    list.querySelectorAll('[data-kllibrary]').forEach((b) => {
      b.onclick = () => { activeView = 'library'; renderMain(); renderSidebar(); };
    });
  }

  function renderMain() {
  const recitersVisibleCount = (typeof state !== "undefined" && state && state.recitersVisibleCount) || 24;
  const list = (typeof state !== 'undefined' && state && Array.isArray(state.reciters) && state.reciters.length)
    ? state.reciters
    : (typeof FALLBACK_RECITERS !== 'undefined' ? FALLBACK_RECITERS : []);
  const reciterQuery = (typeof state !== 'undefined' && state && state.search ? String(state.search).trim().toLowerCase() : '');
  const filtered = reciterQuery ? list.filter((r) => String(r.name || '').toLowerCase().includes(reciterQuery) || String(r.riwayah || '').toLowerCase().includes(reciterQuery)) : list;
  const visible = filtered.slice(0, recitersVisibleCount);
  const targetHost = document.getElementById('konRecitersGrid') || document.querySelector('.sp-main-body, .listen-main, #listenMain') || container;
  if (targetHost && !targetHost.querySelector('.kon-reciters-grid')) {
    const cardsHtml = visible.map((r, idx) => {
      const safeName = String(r.name || 'قارئ').replace(/"/g, '&quot;');
      const safeRiwayah = String(r.riwayah || 'حفص عن عاصم').replace(/"/g, '&quot;');
      return `<button type="button" class="kon-reciter-card sp-reciter-card" data-reciter-idx="${idx}" style="display:flex;flex-direction:column;gap:0.25rem;padding:0.75rem;border-radius:12px;border:1px solid var(--border-color,rgba(148,163,184,0.28));background:var(--bg-card,#1e293b);color:var(--text-main,#f8fafc);text-align:right;cursor:pointer;"><strong>${safeName}</strong><span style="font-size:0.8rem;opacity:0.78;">${safeRiwayah}</span></button>`;
    }).join('');
    const gridEl = document.createElement('div');
    gridEl.className = 'kon-reciters-grid';
    gridEl.id = 'konRecitersGrid';
    gridEl.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:0.65rem;margin-top:0.75rem;';
    gridEl.innerHTML = cardsHtml;
    targetHost.appendChild(gridEl);
  }

    const main = document.getElementById('klMain');
    if (!main) return;
    const searchEl = document.getElementById('klSearchInp');
    const q = (searchEl && searchEl.value ? searchEl.value : '').trim();

    if (q) {
      const mRec = reciters.filter((r) => matchesQuery(`${r.name} ${r.country || ''} ${r.riwayah || ''}`, q));
      const mSur = surahs.filter((s) => matchesQuery(`سورة ${s.name}`, q) || String(s.number) === q);
      const mRad = radios.filter((r) => matchesQuery(`${r.name} ${r.country || ''} ${r.reciter ? (r.reciter.riwayah || '') : ''}`, q));

      const radBlock = mRad.length ? `<div><div class="kl-shelf-head"><h3>الإذاعات (${mRad.length})</h3></div><div class="kl-radio-grid">${mRad.slice(0, 60).map((rad) => {
        const isStream = rad.kind === 'stream' && rad.reciter;
        const badge = isStream ? 'متواصلة' : 'مباشر';
        const art = isStream ? avatarHtml(rad.reciter, 'sq') : '<div class="kl-avatar sq">📻</div>';
        return `<button type="button" class="kl-card kl-radio-card" data-klrad="${rad.id}">
          <div class="kl-card-art-wrap"><span class="kl-live-badge ${isStream ? 'is-stream' : ''}">${badge}</span>${art}<div class="kl-play-dot">▶</div></div>
          <strong>${rad.name}</strong><span>${rad.country || 'بث مباشر 24/7'}</span>
        </button>`;
      }).join('')}</div></div>` : '';

      const recBlock = mRec.length ? `<div><div class="kl-shelf-head"><h3>القراء</h3></div><div class="kl-shelf-row">${mRec.slice(0, 36).map((r) => `
        <button type="button" class="kl-card" data-klrec="${r.id}">
          <div class="kl-card-art-wrap">${avatarHtml(r, 'round')}<div class="kl-play-dot">▶</div></div>
          <strong>${r.name}</strong><span>${r.country || r.riwayah || 'قارئ قرآن'}</span>
        </button>`).join('')}</div></div>` : '';

      const surBlock = mSur.length ? `<div><div class="kl-shelf-head"><h3>السور (${mSur.length})</h3></div><div class="kl-track-table">${mSur.slice(0, 24).map((s) => `
        <div class="kl-track-row" data-klplays="${s.number}">
          <div class="kl-track-num">${s.number}</div>
          <div><div class="kl-track-title">سورة ${s.name}</div><div class="kl-track-sub">${selectedReciter.name}</div></div>
          <div class="kl-track-meta">${s.numberOfAyahs || ''} آية</div>
          <div class="kl-row-actions"><button type="button" class="kl-heart-btn" data-kladdpl="${s.number}" title="إضافة لقائمة">＋</button></div>
        </div>`).join('')}</div></div>` : '';

      main.innerHTML = `
        <h2 class="kl-greeting">نتائج البحث عن «${q}»</h2>
        ${activeView === 'radios' ? radBlock + recBlock + surBlock : recBlock + radBlock + surBlock}
        ${!mRec.length && !mSur.length && !mRad.length ? '<p style="color:var(--text-muted);">لا توجد نتائج مطابقة.</p>' : ''}
      `;
      bindMain(main);
      return;
    }

    if (activeView === 'reciter') {
      const r = selectedReciter;
      const isFol = getFavReciters().includes(r.id);
      main.innerHTML = `
        <div class="kl-artist-hero">
          ${avatarHtml(r, 'round', '', 'width:124px;height:124px;font-size:2.8rem;')}
          <div class="kl-artist-info">
            <div class="kl-verified">✓ قارئ متاح • ${r.riwayah || 'حفص عن عاصم'}</div>
            <h2>${r.name}</h2>
            <p>${r.country || 'العالم الإسلامي'} • ${surahs.length} سورة متاحة للاستماع</p>
          </div>
        </div>
        <div class="kl-action-bar">
          <button type="button" class="kl-big-play" id="klArtPlayAll">▶</button>
          <button type="button" class="kl-outline-btn ${isFol ? 'active' : ''}" id="klArtFollow">${isFol ? 'تتابعه ✓' : 'متابعة'}</button>
          <button type="button" class="kl-outline-btn" id="klArtBack">← الرئيسية</button>
        </div>
        <div class="kl-track-table">
          <div class="kl-track-head"><div>#</div><div>السورة</div><div class="kl-track-meta">الآيات</div><div></div></div>
          ${surahs.map((s) => {
            const playing = currentTrack.type === 'surah' && currentTrack.reciter.id === r.id && currentTrack.surah.number === s.number;
            const liked = getFavSurahs().includes(trackKey(r.id, s.number));
            return `
              <div class="kl-track-row ${playing ? 'playing' : ''}" data-klplays="${s.number}">
                <div class="kl-track-num">${playing && !audio.paused ? 'ılı' : s.number}</div>
                <div><div class="kl-track-title">سورة ${s.name}</div><div class="kl-track-sub">${r.name}</div></div>
                <div class="kl-track-meta">${s.numberOfAyahs || ''} آية</div>
                <div class="kl-row-actions">
                  <button type="button" class="kl-heart-btn" data-kladdpl="${s.number}" title="إضافة لقائمة تشغيل">＋</button>
                  <button type="button" class="kl-heart-btn ${liked ? 'liked' : ''}" data-kllikes="${s.number}" title="المفضلة">${liked ? '♥' : '♡'}</button>
                </div>
              </div>`;
          }).join('')}
        </div>
      `;
      main.querySelector('#klArtPlayAll').onclick = () => playSurah(r, surahs[0]);
      main.querySelector('#klArtBack').onclick = () => { activeView = 'home'; renderMain(); };
      main.querySelector('#klArtFollow').onclick = () => {
        const list = getFavReciters();
        const i = list.indexOf(r.id);
        if (i >= 0) { list.splice(i, 1); toast('أُلغيت المتابعة'); }
        else { list.unshift(r.id); toast('تتابع القارئ الآن ✓'); }
        writeJson(FAV_RECITERS_KEY, list);
        renderMain();
        renderSidebar();
      };
      bindMain(main);
      return;
    }

    if (activeView === 'radios') {
      const filteredRadios = radios.filter((rad) => {
        if (radioFilter === 'live') return rad.category === 'live' || (!rad.category && rad.kind !== 'stream');
        if (radioFilter === 'stream') return rad.kind === 'stream';
        if (radioFilter === 'special') return rad.category === 'special';
        return true;
      });
      const shownRadios = filteredRadios.slice(0, radiosVisibleCount);
      const liveTotal = radios.filter((x) => x.category === 'live' || (!x.category && x.kind !== 'stream')).length;
      const specTotal = radios.filter((x) => x.category === 'special').length;

      main.innerHTML = `
        <div class="kl-shelf-head" style="flex-wrap:wrap;gap:0.5rem;">
          <h2 class="kl-greeting" style="margin:0;">الإذاعات القرآنية</h2>
          <span class="kl-count-pill">${filteredRadios.length} إذاعة</span>
        </div>
        <div class="kl-chips" style="margin-bottom:0.85rem;">
          <button type="button" class="kl-chip ${radioFilter === 'all' ? 'active' : ''}" data-klrfilter="all">الكل (${radios.length})</button>
          <button type="button" class="kl-chip ${radioFilter === 'live' ? 'active' : ''}" data-klrfilter="live">بث مباشر (${liveTotal})</button>
          <button type="button" class="kl-chip ${radioFilter === 'special' ? 'active' : ''}" data-klrfilter="special">تفسير وأذكار (${specTotal})</button>
        </div>
        <div class="kl-radio-grid">
          ${shownRadios.map((rad) => {
            const isStream = rad.kind === 'stream' && rad.reciter;
            const isPlayingRad = isStream
              ? (currentTrack.type === 'surah' && currentTrack.reciter && currentTrack.reciter.id === rad.reciter.id && !audio.paused)
              : (currentTrack.type === 'radio' && currentTrack.radio.id === rad.id && !audio.paused);
            const art = isStream ? avatarHtml(rad.reciter, 'sq') : '<div class="kl-avatar sq">📻</div>';
            const badgeText = isPlayingRad ? 'تعمل الآن' : (isStream ? 'متواصلة' : 'مباشر');
            return `
              <button type="button" class="kl-card kl-radio-card ${isPlayingRad ? 'is-playing' : ''}" data-klrad="${rad.id}">
                <div class="kl-card-art-wrap">
                  <span class="kl-live-badge ${isStream && !isPlayingRad ? 'is-stream' : ''}">${badgeText}</span>
                  ${art}
                  <div class="kl-play-dot">${isPlayingRad ? '⏸' : '▶'}</div>
                </div>
                <strong>${rad.name}</strong><span>${rad.country || 'بث مباشر 24/7'}</span>
              </button>`;
          }).join('')}
        </div>
        ${radiosVisibleCount < filteredRadios.length ? `
          <div class="kl-load-more-wrap" style="display:flex;gap:0.5rem;justify-content:center;flex-wrap:wrap;">
            <button type="button" class="kl-load-more-btn" id="klMoreRadiosBtn">عرض المزيد (${filteredRadios.length - radiosVisibleCount})</button>
            <button type="button" class="kl-load-more-btn" id="klAllRadiosBtn">عرض الكل (${filteredRadios.length})</button>
          </div>` : ''}
      `;
      main.querySelectorAll('[data-klrfilter]').forEach((btn) => {
        btn.onclick = () => {
          radioFilter = btn.dataset.klrfilter;
          radiosVisibleCount = 60;
          renderMain();
        };
      });
      const moreR = main.querySelector('#klMoreRadiosBtn');
      if (moreR) moreR.onclick = () => { radiosVisibleCount += 60; renderMain(); };
      const allR = main.querySelector('#klAllRadiosBtn');
      if (allR) allR.onclick = () => { radiosVisibleCount = filteredRadios.length; renderMain(); };
      bindMain(main);
      return;
    }

    if (activeView === 'mix') {
      const mix = selectedMix;
      const mixRec = reciters.find((x) => x.id === mix.reciterId) || reciters[0];
      const mixSurahs = mix.surahs.map((num) => surahs.find((s) => s.number === num)).filter(Boolean);
      main.innerHTML = `
        <div class="kl-artist-hero">
          <div class="kl-avatar sq" style="width:116px;height:116px;font-size:2.6rem;">♪</div>
          <div class="kl-artist-info">
            <div class="kl-verified">قائمة قرآنية مختارة</div>
            <h2>${mix.title}</h2>
            <p>${mix.desc} • بصوت ${mixRec.name}</p>
          </div>
        </div>
        <div class="kl-action-bar">
          <button type="button" class="kl-big-play" id="klMixPlayBtn">▶</button>
          <button type="button" class="kl-outline-btn" id="klMixBackBtn">← الرئيسية</button>
        </div>
        <div class="kl-track-table">
          ${mixSurahs.map((s) => {
            const liked = getFavSurahs().includes(trackKey(mixRec.id, s.number));
            return `
              <div class="kl-track-row" data-klmixs="${s.number}">
                <div class="kl-track-num">${s.number}</div>
                <div><div class="kl-track-title">سورة ${s.name}</div><div class="kl-track-sub">${mixRec.name}</div></div>
                <div class="kl-track-meta">${s.numberOfAyahs || ''} آية</div>
                <div class="kl-row-actions">
                  <button type="button" class="kl-heart-btn" data-klmixadd="${s.number}">＋</button>
                  <button type="button" class="kl-heart-btn ${liked ? 'liked' : ''}" data-klmixlike="${s.number}">${liked ? '♥' : '♡'}</button>
                </div>
              </div>`;
          }).join('')}
        </div>
      `;
      main.querySelector('#klMixPlayBtn').onclick = () => { if (mixSurahs[0]) playSurah(mixRec, mixSurahs[0]); };
      main.querySelector('#klMixBackBtn').onclick = () => { activeView = 'home'; renderMain(); };
      main.querySelectorAll('[data-klmixs]').forEach((row) => {
        row.onclick = (e) => {
          if (e.target.closest('[data-klmixlike], [data-klmixadd]')) return;
          const s = surahs.find((x) => x.number === Number(row.dataset.klmixs));
          if (s) playSurah(mixRec, s);
        };
      });
      main.querySelectorAll('[data-klmixlike]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const s = surahs.find((x) => x.number === Number(btn.dataset.klmixlike));
          if (s) { toggleLike(mixRec, s); renderMain(); }
        };
      });
      main.querySelectorAll('[data-klmixadd]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const s = surahs.find((x) => x.number === Number(btn.dataset.klmixadd));
          if (s) openAddToPlaylistModal(mixRec, s);
        };
      });
      return;
    }

    if (activeView === 'playlist') {
      const pls = getPlaylists();
      const pl = pls.find((x) => x.id === selectedPlaylistId);
      if (!pl) { activeView = 'library'; renderMain(); return; }
      const items = (pl.items || []).map((it) => ({
        reciter: reciters.find((x) => x.id === it.reciterId) || reciters[0],
        surah: surahs.find((x) => x.number === Number(it.surahNum)) || surahs[0]
      }));
      main.innerHTML = `
        <div class="kl-artist-hero">
          <div class="kl-avatar sq" style="width:116px;height:116px;font-size:2.6rem;">♫</div>
          <div class="kl-artist-info">
            <div class="kl-verified">قائمة تشغيل شخصية</div>
            <h2>${pl.name}</h2>
            <p>${items.length} تلاوة محفوظة</p>
          </div>
        </div>
        <div class="kl-action-bar">
          <button type="button" class="kl-big-play" id="klPlPlayAll">▶</button>
          <button type="button" class="kl-outline-btn" id="klPlDelete">حذف القائمة</button>
          <button type="button" class="kl-outline-btn" id="klPlBack">← مكتبتك</button>
        </div>
        ${items.length ? `<div class="kl-track-table">${items.map((it, idx) => `
          <div class="kl-track-row" data-klplidx="${idx}">
            <div class="kl-track-num">${idx + 1}</div>
            <div><div class="kl-track-title">سورة ${it.surah.name}</div><div class="kl-track-sub">${it.reciter.name}</div></div>
            <div class="kl-track-meta">${it.surah.numberOfAyahs || ''} آية</div>
            <div class="kl-row-actions">
              <button type="button" class="kl-heart-btn" data-klplrem="${idx}" title="إزالة">✕</button>
            </div>
          </div>`).join('')}</div>` : '<p style="color:var(--text-muted);">القائمة فارغة — افتح أي قارئ واضغط زر (＋) بجانب السورة لإضافتها هنا.</p>'}
      `;
      main.querySelector('#klPlPlayAll').onclick = () => { if (items[0]) playSurah(items[0].reciter, items[0].surah); else toast('القائمة فارغة'); };
      main.querySelector('#klPlBack').onclick = () => { activeView = 'library'; renderMain(); };
      main.querySelector('#klPlDelete').onclick = () => {
        savePlaylists(getPlaylists().filter((x) => x.id !== pl.id));
        activeView = 'library';
        renderSidebar();
        renderMain();
        toast('تم حذف القائمة');
      };
      main.querySelectorAll('[data-klplidx]').forEach((row) => {
        row.onclick = (e) => {
          if (e.target.closest('[data-klplrem]')) return;
          const it = items[Number(row.dataset.klplidx)];
          if (it) playSurah(it.reciter, it.surah);
        };
      });
      main.querySelectorAll('[data-klplrem]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const all = getPlaylists();
          const cur = all.find((x) => x.id === pl.id);
          if (cur) { cur.items.splice(Number(btn.dataset.klplrem), 1); savePlaylists(all); }
          renderSidebar();
          renderMain();
        };
      });
      return;
    }

    if (activeView === 'library') {
      const favKeys = getFavSurahs();
      const pls = getPlaylists();
      main.innerHTML = `
        <div class="kl-shelf-head">
          <h2 class="kl-greeting" style="margin:0;">أعجبني وقوائمك</h2>
          <button type="button" class="kl-outline-btn active" id="klLibCreateBtn">+ قائمة جديدة</button>
        </div>
        ${pls.length ? `<div><div class="kl-shelf-head"><h3>قوائمك الشخصية (${pls.length})</h3></div><div class="kl-shelf-row">${pls.map((p) => `
          <button type="button" class="kl-card" data-klopenpl="${p.id}">
            <div class="kl-card-art-wrap"><div class="kl-avatar sq">♫</div><div class="kl-play-dot">▶</div></div>
            <strong>${p.name}</strong><span>${(p.items || []).length} سورة</span>
          </button>`).join('')}</div></div>` : ''}
        <div>
          <div class="kl-shelf-head"><h3>التلاوات المفضلة / أعجبني (${favKeys.length})</h3></div>
          ${favKeys.length ? `<div class="kl-track-table">${favKeys.map((key) => {
            const [rid, snum] = key.split('__');
            const r = reciters.find((x) => x.id === rid) || reciters[0];
            const s = surahs.find((x) => x.number === Number(snum)) || surahs[0];
            return `
              <div class="kl-track-row" data-klfavplay="${key}">
                <div class="kl-track-num">♥</div>
                <div><div class="kl-track-title">سورة ${s.name}</div><div class="kl-track-sub">${r.name}</div></div>
                <div class="kl-track-meta">${s.numberOfAyahs || ''} آية</div>
                <div class="kl-row-actions"><button type="button" class="kl-heart-btn liked" data-klfavrem="${key}">♥</button></div>
              </div>`;
          }).join('')}</div>` : '<p style="color:var(--text-muted); margin:0;">لم تضف تلاوات للمفضلة بعد — اضغط القلب (♡) بجانب أي سورة.</p>'}
        </div>
        <div>
          <div class="kl-shelf-head"><h3>قوائم مختارة</h3></div>
          <div class="kl-shelf-row">
            ${MIXES.map((m) => `
              <button type="button" class="kl-card" data-klmix="${m.id}">
                <div class="kl-card-art-wrap"><div class="kl-avatar sq">♪</div><div class="kl-play-dot">▶</div></div>
                <strong>${m.title}</strong><span>${m.desc}</span>
              </button>`).join('')}
          </div>
        </div>
      `;
      main.querySelector('#klLibCreateBtn').onclick = promptCreatePlaylist;
      main.querySelectorAll('[data-klopenpl]').forEach((b) => {
        b.onclick = () => { selectedPlaylistId = b.dataset.klopenpl; activeView = 'playlist'; renderMain(); renderSidebar(); };
      });
      main.querySelectorAll('[data-klfavplay]').forEach((row) => {
        row.onclick = (e) => {
          if (e.target.closest('[data-klfavrem]')) return;
          const [rid, snum] = row.dataset.klfavplay.split('__');
          playSurah(reciters.find((x) => x.id === rid) || reciters[0], surahs.find((x) => x.number === Number(snum)) || surahs[0]);
        };
      });
      main.querySelectorAll('[data-klfavrem]').forEach((btn) => {
        btn.onclick = (e) => {
          e.stopPropagation();
          const [rid, snum] = btn.dataset.klfavrem.split('__');
          toggleLike(reciters.find((x) => x.id === rid) || reciters[0], surahs.find((x) => x.number === Number(snum)) || surahs[0]);
          renderMain();
        };
      });
      bindMain(main);
      return;
    }

    // الرئيسية الكاملة (بدون أي تمرير أفقي يخفي المحتوى!)
    const hr = new Date().getHours();
    const greet = hr < 12 ? 'صباح الخير والسكينة' : (hr < 18 ? 'طاب يومك بذكر الله' : 'مساء الطمأنينة والقرآن');
    const last = readJson(LAST_KEY, null);
    const shownReciters = reciters.slice(0, recitersVisibleCount);
    if (homeChip === 'radios') homeChip = 'all';

    main.innerHTML = `
      <div class="kl-chips">
        <button type="button" class="kl-chip ${homeChip === 'all' ? 'active' : ''}" data-klhchip="all">الكل</button>
        <button type="button" class="kl-chip ${homeChip === 'reciters' ? 'active' : ''}" data-klhchip="reciters">القراء</button>

      </div>
      <h2 class="kl-greeting">${greet}</h2>

      ${last ? `
        <div class="kl-resume-banner">
          <div>
            <strong>🎧 متابعة آخر استماع: سورة ${last.sName || ''}</strong>
            <span>${last.rName || ''}</span>
          </div>
          <button type="button" class="kl-outline-btn active" id="klResumeLastBtn">▶ استكمال</button>
        </div>
      ` : ''}

      ${homeChip !== 'radios' ? `
        <div class="kl-quick-grid">
          ${reciters.slice(0, 8).map((r) => `
            <button type="button" class="kl-quick-tile" data-klrec="${r.id}">
              ${avatarHtml(r, 'sq')}
              <strong>${r.name}</strong>
              <div class="kl-play-dot">▶</div>
            </button>`).join('')}
        </div>

        <div>
          <div class="kl-shelf-head"><h3>قوائم قرآنية مختارة</h3></div>
          <div class="kl-shelf-row">
            ${MIXES.map((m) => `
              <button type="button" class="kl-card" data-klmix="${m.id}">
                <div class="kl-card-art-wrap"><div class="kl-avatar sq">♪</div><div class="kl-play-dot">▶</div></div>
                <strong>${m.title}</strong><span>${m.desc}</span>
              </button>`).join('')}
          </div>
        </div>

        <div>
          <div class="kl-shelf-head">
            <h3>مكتبة القراء</h3>
            <span class="kl-count-pill">${reciters.length} قارئ متاح</span>
          </div>
          <div class="kl-shelf-row">
            ${shownReciters.map((r) => `
              <button type="button" class="kl-card" data-klrec="${r.id}">
                <div class="kl-card-art-wrap">${avatarHtml(r, 'round')}<div class="kl-play-dot">▶</div></div>
                <strong>${r.name}</strong><span>${r.country || r.riwayah || 'قارئ قرآن'}</span>
              </button>`).join('')}
          </div>

        </div>
      ` : ''}

      
    `;

    const resBtn = main.querySelector('#klResumeLastBtn');
    if (resBtn && last) {
      resBtn.onclick = () => {
        const r = reciters.find((x) => x.id === last.reciterId) || reciters[0];
        const s = surahs.find((x) => x.number === Number(last.surahNum)) || surahs[0];
        playSurah(r, s);
      };
    }
    const moreRec = main.querySelector('#klMoreRecBtn');
    if (moreRec) {
      moreRec.onclick = () => {

        renderMain();
        loadReciterPhotos(reciters.slice(recitersVisibleCount - 24, recitersVisibleCount));
      };
    }
    const allRad = main.querySelector('#klAllRadiosBtn');
    if (allRad) allRad.onclick = () => { activeView = 'radios'; renderMain(); };
    main.querySelectorAll('[data-klhchip]').forEach((b) => {
      b.onclick = () => { homeChip = b.dataset.klhchip; renderMain(); };
    });
    bindMain(main);
  }

  function bindMain(root) {
    root.querySelectorAll('[data-klrec]').forEach((el) => {
      el.onclick = () => {
        const r = reciters.find((x) => x.id === el.dataset.klrec);
        if (r) { selectedReciter = r; activeView = 'reciter'; renderMain(); renderSidebar(); }
      };
    });
    root.querySelectorAll('[data-klrad]').forEach((el) => {
      el.onclick = () => {
        const rad = radios.find((x) => x.id === el.dataset.klrad);
        if (rad) playRadio(rad);
      };
    });
    root.querySelectorAll('[data-klmix]').forEach((el) => {
      el.onclick = () => {
        selectedMix = MIXES.find((x) => x.id === el.dataset.klmix) || MIXES[0];
        activeView = 'mix';
        renderMain();
        renderSidebar();
      };
    });
    root.querySelectorAll('[data-klplays]').forEach((row) => {
      row.onclick = (e) => {
        if (e.target.closest('[data-kllikes], [data-kladdpl]')) return;
        const s = surahs.find((x) => x.number === Number(row.dataset.klplays));
        if (s) playSurah(selectedReciter, s);
      };
    });
    root.querySelectorAll('[data-kllikes]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const s = surahs.find((x) => x.number === Number(btn.dataset.kllikes));
        if (s) { toggleLike(selectedReciter, s); renderMain(); }
      };
    });
    root.querySelectorAll('[data-kladdpl]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const s = surahs.find((x) => x.number === Number(btn.dataset.kladdpl));
        if (s) openAddToPlaylistModal(selectedReciter, s);
      };
    });
  }

  // أزرار الشريط العلوي داخل القسم
  document.getElementById('klAppHomeBtn').onclick = () => {
    if (window.KonApp && typeof window.KonApp.switchView === 'function') window.KonApp.switchView('home');
  };
  document.getElementById('klListenHomeBtn').onclick = () => {
    document.getElementById('klSearchInp').value = '';
    activeView = 'home';
    renderMain();
  };
  document.getElementById('klTopRadiosBtn').onclick = () => {
    document.getElementById('klSearchInp').value = '';
    activeView = 'radios';
    renderMain();
  };
  document.getElementById('klTopFavBtn').onclick = () => {
    document.getElementById('klSearchInp').value = '';
    activeView = 'library';
    renderMain();
  };
  document.getElementById('klSearchInp').oninput = () => renderMain();
  container.querySelectorAll('[data-klfilt]').forEach((b) => {
    b.onclick = () => {
      container.querySelectorAll('[data-klfilt]').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      libFilter = b.dataset.klfilt;
      renderSidebar();
    };
  });
  document.getElementById('klCreatePlBtn').onclick = promptCreatePlaylist;

  // ربط أزرار المشغل
  document.getElementById('klBarPlay').onclick = (e) => { e.stopPropagation(); togglePlay(); };
  document.getElementById('klFpPlay').onclick = togglePlay;
  document.getElementById('klBarNext').onclick = nextSurah;
  document.getElementById('klFpNext').onclick = nextSurah;
  document.getElementById('klBarPrev').onclick = prevSurah;
  document.getElementById('klFpPrev').onclick = prevSurah;
  ['klBarShuffle', 'klFpShuffle'].forEach((id) => {
    document.getElementById(id).onclick = () => { isShuffle = !isShuffle; syncPlayerUI(); toast(isShuffle ? 'التشغيل العشوائي مفعّل' : 'التشغيل العشوائي متوقف'); };
  });
  ['klBarRepeat', 'klFpRepeat'].forEach((id) => {
    document.getElementById(id).onclick = () => { isRepeat = !isRepeat; syncPlayerUI(); toast(isRepeat ? 'التكرار مفعّل' : 'التكرار متوقف'); };
  });
  ['klNpHeart', 'klBarHeart', 'klFpHeart'].forEach((id) => {
    document.getElementById(id).onclick = (e) => {
      e.stopPropagation();
      if (currentTrack.type === 'surah') toggleLike(currentTrack.reciter, currentTrack.surah);
    };
  });
  ['klBarSeek', 'klFpSeek'].forEach((id) => {
    document.getElementById(id).oninput = (e) => {
      if (isFinite(audio.duration) && audio.duration > 0) audio.currentTime = (Number(e.target.value) / 100) * audio.duration;
    };
  });
  document.getElementById('klBarVol').oninput = (e) => { audio.volume = Number(e.target.value); };
  function cycleSpeed() {
    speedIdx = (speedIdx + 1) % SPEEDS.length;
    audio.playbackRate = SPEEDS[speedIdx];
    document.getElementById('klBarSpeed').textContent = SPEEDS[speedIdx] + 'x';
    document.getElementById('klFpSpeed').textContent = 'السرعة: ' + SPEEDS[speedIdx] + 'x';
  }
  document.getElementById('klBarSpeed').onclick = cycleSpeed;
  document.getElementById('klFpSpeed').onclick = cycleSpeed;
  function toggleSleep() {
    if (sleepTimer) { clearTimeout(sleepTimer); sleepTimer = null; toast('تم إلغاء مؤقت النوم'); }
    else { sleepTimer = setTimeout(() => { audio.pause(); sleepTimer = null; toast('انتهى مؤقت النوم 🌙'); }, 30 * 60 * 1000); toast('مؤقت النوم: يتوقف بعد 30 دقيقة 🌙'); }
  }
  document.getElementById('klBarSleep').onclick = toggleSleep;
  document.getElementById('klFpSleep').onclick = toggleSleep;
  document.getElementById('klBarOpenFull').onclick = () => fullPlayer.classList.add('open');
  document.getElementById('klBarExpand').onclick = () => fullPlayer.classList.add('open');
  document.getElementById('klFpClose').onclick = () => fullPlayer.classList.remove('open');

  // واجهة الشريط السفلي في app.js
  window.KonListen = {
    setPanel(panelKey) {
      if (panelKey === 'reciters') activeView = 'home';
      else if (panelKey === 'radios') activeView = 'radios';
      else if (panelKey === 'library' || panelKey === 'favorites') activeView = 'library';
      else activeView = 'home';
      document.getElementById('klSearchInp').value = '';
      renderMain();
      renderSidebar();
    }
  };

  async function hydrateData() {
    try {
      const sr = await fetch('https://api.alquran.cloud/v1/surah');
      const sj = await sr.json();
      if (sj.code === 200 && Array.isArray(sj.data) && sj.data.length === 114) {
        surahs = sj.data.map((s) => ({ number: s.number, name: s.name.replace(/^سُورَةُ\s*/, ''), numberOfAyahs: s.numberOfAyahs }));
      }
    } catch {}

    try {
      const rr = await fetch('https://mp3quran.net/api/v3/reciters?language=ar');
      const rj = await rr.json();
      if (rj && Array.isArray(rj.reciters) && rj.reciters.length > 20) {
        const seen = new Set(FALLBACK_RECITERS.map((x) => x.name));
        const seenServers = new Set(FALLBACK_RECITERS.map((x) => x.server));
        const extras = [];
        rj.reciters.forEach((rec) => {
          if (!rec || !Array.isArray(rec.moshaf)) return;
          rec.moshaf.forEach((m, idx) => {
            if (!m || !m.server || seenServers.has(m.server)) return;
            seenServers.add(m.server);
            const riw = m.name || 'حفص عن عاصم';
            const displayName = idx === 0 && !seen.has(rec.name) ? rec.name : `${rec.name} (${riw})`;
            extras.push({
              id: `mp3_${rec.id}_${idx}`,
              name: displayName,
              wiki: rec.name,
              server: m.server,
              country: '',
              riwayah: riw,
              bio: `${rec.name} — ${riw}`
            });
          });
        });
        const combined = FALLBACK_RECITERS.concat(extras);
        const primary = combined.filter((x, idx) => idx < FALLBACK_RECITERS.length || !x.name.includes('('));
        const variants = combined.filter((x, idx) => idx >= FALLBACK_RECITERS.length && x.name.includes('('));
        primary.sort((a, b) => priorityRank(a.name) - priorityRank(b.name));
        reciters = primary.concat(variants);
      }
    } catch {}

    let liveList = [...FALLBACK_RADIOS];
    try {
      const radRes = await fetch('https://mp3quran.net/api/v3/radios?language=ar');
      const radJson = await radRes.json();
      if (radJson && Array.isArray(radJson.radios) && radJson.radios.length > 10) {
        const seenUrls = new Set(FALLBACK_RADIOS.map((x) => x.url));
        const extraLive = radJson.radios
          .filter((x) => x && x.name && x.url && !seenUrls.has(x.url))
          .map((x) => {
            const norm = normalizeAr(x.name);
            const isSpecial = norm.includes('تفسير') || norm.includes('اذكار') || norm.includes('رقيه') || norm.includes('تكبير') || norm.includes('سكين') || norm.includes('فتاوي') || norm.includes('سيره') || norm.includes('دعاء');
            return {
              id: 'rad_' + x.id,
              name: x.name,
              url: x.url,
              country: isSpecial ? 'محتوى إسلامي مباشر' : 'بث مباشر 24/7',
              category: isSpecial ? 'special' : 'live'
            };
          });
        liveList = FALLBACK_RADIOS.concat(extraLive);
      }
    } catch {}

    if (liveList.length < 50) {
      const continuousStations = buildContinuousStations(reciters);
      radios = liveList.concat(continuousStations).slice(0, 50);
    } else {
      radios = liveList.slice(0, 50);
    }

    renderSidebar();
    renderMain();
    syncPlayerUI();
    loadReciterPhotos(reciters.slice(0, 100));
  }

  radios = FALLBACK_RADIOS.concat(buildContinuousStations(FALLBACK_RECITERS)).slice(0, 50);
  renderSidebar();
  renderMain();
  syncPlayerUI();
  updateBarVisibility();
  hydrateData();
})();