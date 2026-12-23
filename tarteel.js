/* ================================================================
   قسم التلاوة الذكية — ملف مستقل (tarteel.js)
   التدفق البسيط:
   1) زر «ابدأ التلاوة»
   2) يظهر زرّان واضحان: «اختبار الحفظ» | «اختبار التجويد»
   • اختبار الحفظ: إخفاء الآيات، تحديد السورة تلقائيًا، متابعة كلمة بكلمة، رصد النسيان والأخطاء
   • اختبار التجويد: 4 خطوات (اختيار الاختبار ← تسجيل التلاوة ← تحليل الأحكام ← عرض نتيجة تجريبية واضحة)
   ================================================================ */
(function () {
  const container = document.getElementById('view-tarteel');
  if (!container) return;

  const TOTAL_PAGES = 604;
  const MISTAKES_KEY = 'kon_tarteel_mistakes_v1';
  const LAST_PAGE_KEY = 'kon_tarteel_last_page_v1';
  const ENGINE_MODE_KEY = 'kon_tarteel_engine_mode_v1';
  const API_URL_KEY = 'kon_tarteel_api_url_v1';
  const HIZF_MASK_KEY = 'kon_tarteel_hifz_mask_v1';
  let hifzMaskEnabled = localStorage.getItem(HIZF_MASK_KEY) !== '0';
  const LOCAL_WHISPER_MODEL = 'Mustanad/whisper-base-ar-quran-onnx';
  let engineMode = localStorage.getItem(ENGINE_MODE_KEY) || 'auto'; // 'auto' | 'local_whisper' | 'browser'
  const DEFAULT_WHISPER_API_URL = 'https://kon-quran-api.onrender.com/transcribe';
  const savedApiUrl = (localStorage.getItem(API_URL_KEY) || '').trim();
  let whisperApiUrl = (!savedApiUrl || savedApiUrl.includes('workers.dev')) ? DEFAULT_WHISPER_API_URL : savedApiUrl;
  if (savedApiUrl && savedApiUrl.includes('workers.dev')) { try { localStorage.setItem(API_URL_KEY, DEFAULT_WHISPER_API_URL); } catch (_) {} }
  let localWhisperPipe = null;
  let localWhisperLoading = false;
  let localWhisperPromise = null;
  let lwRec = null;
  let lwStream = null;
  let lwBusy = false;
  let lwAudioCtx = null;
  let apiRec = null;
  let apiStream = null;
  let apiSending = false;
  let activeEngineLabel = 'فوري محلي';
  let candidateChoices = [];

  const SURAHS_META = [
    [1,'الفاتحة',1],[2,'البقرة',2],[3,'آل عمران',50],[4,'النساء',77],[5,'المائدة',106],
    [6,'الأنعام',128],[7,'الأعراف',151],[8,'الأنفال',177],[9,'التوبة',187],[10,'يونس',208],
    [11,'هود',221],[12,'يوسف',235],[13,'الرعد',249],[14,'إبراهيم',255],[15,'الحجر',262],
    [16,'النحل',267],[17,'الإسراء',282],[18,'الكهف',293],[19,'مريم',305],[20,'طه',312],
    [21,'الأنبياء',322],[22,'الحج',332],[23,'المؤمنون',342],[24,'النور',350],[25,'الفرقان',359],
    [26,'الشعراء',367],[27,'النمل',377],[28,'القصص',385],[29,'العنكبوت',396],[30,'الروم',404],
    [31,'لقمان',411],[32,'السجدة',415],[33,'الأحزاب',418],[34,'سبأ',428],[35,'فاطر',434],
    [36,'يس',440],[37,'الصافات',446],[38,'ص',453],[39,'الزمر',458],[40,'غافر',467],
    [41,'فصلت',477],[42,'الشورى',483],[43,'الزخرف',489],[44,'الدخان',496],[45,'الجاثية',499],
    [46,'الأحقاف',502],[47,'محمد',507],[48,'الفتح',511],[49,'الحجرات',515],[50,'ق',518],
    [51,'الذاريات',520],[52,'الطور',523],[53,'النجم',526],[54,'القمر',528],[55,'الرحمن',531],
    [56,'الواقعة',534],[57,'الحديد',537],[58,'المجادلة',542],[59,'الحشر',545],[60,'الممتحنة',549],
    [61,'الصف',551],[62,'الجمعة',553],[63,'المنافقون',554],[64,'التغابن',556],[65,'الطلاق',558],
    [66,'التحريم',560],[67,'الملك',562],[68,'القلم',564],[69,'الحاقة',566],[70,'المعارج',568],
    [71,'نوح',570],[72,'الجن',572],[73,'المزمل',574],[74,'المدثر',575],[75,'القيامة',577],
    [76,'الإنسان',578],[77,'المرسلات',580],[78,'النبأ',582],[79,'النازعات',583],[80,'عبس',585],
    [81,'التكوير',586],[82,'الانفطار',587],[83,'المطففين',587],[84,'الانشقاق',589],[85,'البروج',590],
    [86,'الطارق',591],[87,'الأعلى',591],[88,'الغاشية',592],[89,'الفجر',593],[90,'البلد',594],
    [91,'الشمس',595],[92,'الليل',595],[93,'الضحى',596],[94,'الشرح',596],[95,'التين',597],
    [96,'العلق',597],[97,'القدر',598],[98,'البينة',598],[99,'الزلزلة',599],[100,'العاديات',599],
    [101,'القارعة',600],[102,'التكاثر',600],[103,'العصر',601],[104,'الهمزة',601],[105,'الفيل',601],
    [106,'قريش',602],[107,'الماعون',602],[108,'الكوثر',602],[109,'الكافرون',603],[110,'النصر',603],
    [111,'المسد',603],[112,'الإخلاص',604],[113,'الفلق',604],[114,'الناس',604]
  ];

  // أنواع اختبارات التجويد الـ 7 بآيات قرآنية حقيقية وصوت نموذج صحيح (العفاسي)
  const TAJWEED_TESTS = [
    {
      id: 'comprehensive',
      title: 'اختبار شامل',
      desc: 'مجموعة من أحكام التجويد (المدود، الغنة، الإخفاء، القلقلة، مخارج الحروف)',
      featured: true,
      surah: 112,
      ayah: 1,
      ref: 'سورة الإخلاص • الآيات ١–٤',
      text: 'قُلْ هُوَ اللَّهُ أَحَدٌ ﴿١﴾ اللَّهُ الصَّمَدُ ﴿٢﴾ لَمْ يَلِدْ وَلَمْ يُولَدْ ﴿٣﴾ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ ﴿٤﴾',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/112001.mp3',
      rules: [
        { name: 'أحكام الغنة', hint: 'ضبط زمن الغنة بمقدار حركتين', rating: 'جيد جدًا', cls: 'is-vgood' },
        { name: 'أحكام المدود', hint: 'ضبط مقادير المد الطبيعي والفرعي', rating: 'يحتاج تحسينًا', cls: 'is-warn' },
        { name: 'أحكام الإخفاء', hint: 'تحقيق الإخفاء مع الغنة المناسبة', rating: 'جيد', cls: 'is-good' },
        { name: 'مخارج الحروف', hint: 'إخراج الحروف من مخارجها الصحيحة', rating: 'يحتاج تدريبًا', cls: 'is-train' }
      ],
      score: 85
    },
    {
      id: 'madd',
      title: 'اختبار المدود',
      desc: 'تطبيق أحكام المد ومقاديره (الطبيعي، المتصل، المنفصل، اللازم)',
      surah: 1,
      ayah: 7,
      ref: 'سورة الفاتحة • الآية ٧',
      text: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ ﴿٧﴾',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/001007.mp3',
      rules: [
        { name: 'المد اللازم الكلمي المثقل', hint: 'مد ٦ حركات في (الضَّالِّينَ)', rating: 'يحتاج تحسينًا', cls: 'is-warn' },
        { name: 'المد الطبيعي', hint: 'مد حركتين دون زيادة أو نقص', rating: 'جيد جدًا', cls: 'is-vgood' },
        { name: 'مد العارض للسكون', hint: 'الوقف بحركتين أو ٤ أو ٦ حركات', rating: 'جيد', cls: 'is-good' }
      ],
      score: 82
    },
    {
      id: 'ghunnah',
      title: 'اختبار الغنة',
      desc: 'صحة الغنة ومقدارها في النون والميم المشددتين',
      surah: 114,
      ayah: 1,
      ref: 'سورة الناس • الآيات ١–٣',
      text: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ ﴿١﴾ مَلِكِ النَّاسِ ﴿٢﴾ إِلَٰهِ النَّاسِ ﴿٣﴾',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/114001.mp3',
      rules: [
        { name: 'النون المشددة', hint: 'غنة أكمل ما تكون في (النَّاسِ)', rating: 'جيد جدًا', cls: 'is-vgood' },
        { name: 'زمن الغنة', hint: 'إتمام مقدار حركتين بثبات', rating: 'جيد', cls: 'is-good' }
      ],
      score: 88
    },
    {
      id: 'noon',
      title: 'اختبار النون الساكنة والتنوين',
      desc: 'الإظهار والإدغام والإقلاب والإخفاء',
      surah: 108,
      ayah: 1,
      ref: 'سورة الكوثر • الآيات ١–٣',
      text: 'إِنَّا أَعْطَيْنَاكَ الْكَوْثَرَ ﴿١﴾ فَصَلِّ لِرَبِّكَ وَانْحَرْ ﴿٢﴾ إِنَّ شَانِئَكَ هُوَ الْأَبْتَرُ ﴿٣﴾',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/108002.mp3',
      rules: [
        { name: 'الإظهار الحلقي', hint: 'وضوح النون الساكنة في (وَانْحَرْ)', rating: 'جيد جدًا', cls: 'is-vgood' },
        { name: 'الإدغام', hint: 'دمج النون الساكنة فيما بعدها', rating: 'جيد', cls: 'is-good' },
        { name: 'الإخفاء الحقيقي', hint: 'إخفاء النون مع الغنة المناسبة', rating: 'يحتاج تحسينًا', cls: 'is-warn' },
        { name: 'الإقلاب', hint: 'قلب النون ميمًا مخفاة قبل الباء', rating: 'جيد', cls: 'is-good' }
      ],
      score: 84
    },
    {
      id: 'meem',
      title: 'اختبار الميم الساكنة',
      desc: 'أحكام الميم (الإخفاء الشفوي، الإدغام الشفوي، الإظهار الشفوي)',
      surah: 105,
      ayah: 4,
      ref: 'سورة الفيل • الآيات ٣–٤',
      text: 'وَأَرْسَلَ عَلَيْهِمْ طَيْرًا أَبَابِيلَ ﴿٣﴾ تَرْمِيهِم بِحِجَارَةٍ مِّن سِجِّيلٍ ﴿٤﴾',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/105004.mp3',
      rules: [
        { name: 'الإخفاء الشفوي', hint: 'الميم الساكنة قبل الباء في (تَرْمِيهِم بِحِجَارَةٍ)', rating: 'جيد', cls: 'is-good' },
        { name: 'الإظهار الشفوي', hint: 'إظهار الميم قبل الطاء في (عَلَيْهِمْ طَيْرًا)', rating: 'جيد جدًا', cls: 'is-vgood' },
        { name: 'الإدغام الشفوي', hint: 'إدغام الميم في مثلها بغنة', rating: 'يحتاج تحسينًا', cls: 'is-warn' }
      ],
      score: 83
    },
    {
      id: 'qalqalah',
      title: 'اختبار القلقلة',
      desc: 'صحة نطق حروف القلقلة (ق، ط، ب، ج، د)',
      surah: 113,
      ayah: 1,
      ref: 'سورة الفلق • الآيات ١–٢',
      text: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ﴿١﴾ مِن شَرِّ مَا خَلَقَ ﴿٢﴾',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/113001.mp3',
      rules: [
        { name: 'القلقلة الكبرى عند الوقف', hint: 'وضوح القلقلة في (الْفَلَقِ / خَلَقَ)', rating: 'جيد جدًا', cls: 'is-vgood' },
        { name: 'القلقلة الصغرى', hint: 'نبرة لطيفة وسط الكلمة أو الآية', rating: 'جيد', cls: 'is-good' }
      ],
      score: 87
    },
    {
      id: 'makharij',
      title: 'اختبار مخارج الحروف',
      desc: 'دقة نطق الحروف المتقاربة والتمييز بين التفخيم والترقيق',
      surah: 103,
      ayah: 1,
      ref: 'سورة العصر • الآيات ١–٣',
      text: 'وَالْعَصْرِ ﴿١﴾ إِنَّ الْإِنسَانَ لَفِي خُسْرٍ ﴿٢﴾ إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ ﴿٣﴾',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/103003.mp3',
      rules: [
        { name: 'حروف التفخيم (ص، خ، ط، ض، غ، ق، ظ)', hint: 'تفخيم الصاد في (وَالْعَصْرِ / الصَّبْرِ)', rating: 'يحتاج تدريبًا', cls: 'is-train' },
        { name: 'حروف الحلق', hint: 'ضبط العين والحاء في (وَتَوَاصَوْا بِالْحَقِّ)', rating: 'جيد', cls: 'is-good' }
      ],
      score: 79
    }
  ];

  // ==================== الحالة العامة ====================
  let screen = 'start'; // 'start' | 'choose' | 'memorize' | 'tajweed'
  let tjStep = 1; // 1 select | 2 record | 3 analyzing | 4 result
  let selectedTjTest = TAJWEED_TESTS[0];
  let isTjRecording = false;
  let tjMediaRecorder = null;
  let tjAudioChunks = [];
  let tjRecordedUrl = '';
  let tjTimerInterval = null;
  let tjSeconds = 0;

  // حالة اختبار الحفظ
  let mistakesMap = readJson(MISTAKES_KEY, {});
  let lastPage = Number(localStorage.getItem(LAST_PAGE_KEY) || '0');
  let ayahsData = [];
  let flatWords = [];
  let currentPage = 1;
  let cursorIndex = 0;
  let pageLoaded = false;
  let isDetected = false;
  let isSearchingMatch = false;
  let lockedSurahNum = null;       // قفل السورة بعد تحديدها بثقة لمنع القفز لسورة أخرى
  let preloadedPageNum = null;     // الصفحة التالية محمّلة مسبقًا لقلب فوري بدون تأخير
  let preloadedAyahs = null;
  let detectBufferTokens = [];     // ذاكرة تراكمية لأول كلمات التلاوة
  let highestLoadedPage = 0;       // آخر صفحة مضافة في العرض المتتابع
  let isAppendingPage = false;     // منع التكرار أثناء تحميل الصفحة التالية
  let sessionCorrect = 0;
  let sessionMistakes = 0;
  let lastBeepAt = 0;
  let recognition = null;
  let isListening = false;
  let lastResultIdx = -1;
  let consumedInResult = 0;
  let previewAudio = null;

  function readJson(key, fb) {
    try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fb)); }
    catch { return fb; }
  }
  function saveMistakes() {
    try { localStorage.setItem(MISTAKES_KEY, JSON.stringify(mistakesMap)); } catch {}
  }
  function toast(msg) {
    if (window.KonApp && typeof window.KonApp.showToast === 'function') window.KonApp.showToast(msg);
  }
  function toArabicDigits(num) {
    return String(num).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
  }
  function normalizeArabic(str) {
    return String(str || '')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[ؤئء]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\bالرحمان\b/g, 'الرحمن')
      .replace(/السموات/g, 'السماوات')
      .replace(/صلوه|صلوات/g, 'صلاه')
      .replace(/زكوه/g, 'زكاه')
      .replace(/[^\u0621-\u064A]/g, '')
      .trim();
  }
  function editDistance(a, b) {
    const m = a.length, n = b.length;
    const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        dp[i][j] = a[i - 1] === b[j - 1]
          ? dp[i - 1][j - 1]
          : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
    return dp[m][n];
  }
  function isFuzzyMatch(expectedNorm, spokenNorm, strict = false) {
    if (!expectedNorm || !spokenNorm) return false;
    if (expectedNorm === spokenNorm) return true;
    const minLen = Math.min(expectedNorm.length, spokenNorm.length);
    const maxLen = Math.max(expectedNorm.length, spokenNorm.length);

    // الكلمات القصيرة (حرفان أو 3 أحرف) تتطلب تطابقًا تامًا حتى لا يقفز المؤشر بسبب حروف الجر
    if (maxLen <= 2) return false;
    if (maxLen === 3) {
      if (strict) return false;
      // السماح فقط بفارق الألف أو واو/فاء العطف في بداية الكلمة
      const stripAlef3 = (s) => s.replace(/ا/g, '');
      return stripAlef3(expectedNorm) === stripAlef3(spokenNorm) && minLen >= 2;
    }

    const stripAlef = (s) => s.replace(/ا/g, '');
    if (minLen >= 3 && stripAlef(expectedNorm) === stripAlef(spokenNorm)) return true;

    // منع المطابقة الجزئية لكلمات قصيرة (مثل «في» أو «من» داخل كلمات أطول)
    if (!strict && minLen >= 4 && (minLen / maxLen) >= 0.72) {
      if (expectedNorm.includes(spokenNorm) || spokenNorm.includes(expectedNorm)) return true;
    }

    const dist = editDistance(expectedNorm, spokenNorm);
    const sim = 1 - dist / maxLen;
    return strict ? sim >= 0.80 : (sim >= 0.72 || (maxLen >= 4 && dist === 1 && sim >= 0.75));
  }
  function playErrorBeep() {
    const now = Date.now();
    if (now - lastBeepAt < 650) return;
    lastBeepAt = now;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.16);
      gain.gain.setValueAtTime(0.14, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch {}
  }

  function stopAllAudioAndRec() {
    stopListening();
    stopTjRecording(true);
    if (previewAudio) { previewAudio.pause(); previewAudio = null; }
  }

  // ==================== الرندر الرئيسي ====================
  function render() {
    if (screen === 'start') {
      container.innerHTML = `
        <div class="tr-wrap">
          <header class="tr-header">
            <div>
              <h2>🎙️ التلاوة الذكية</h2>
              <p>تسميع القرآن ومراجعة أحكام التجويد بخطوات واضحة وبسيطة</p>
            </div>
          </header>

          <section class="tr-card tr-entry-card">
            <div class="tr-entry-icon">🎙️</div>
            <h3>جاهز لبدء التلاوة؟</h3>
            <p>اضغط على زر «ابدأ التلاوة» ثم اختر بين اختبار الحفظ أو اختبار التجويد.</p>
            <button type="button" class="tr-big-start-btn" id="trBigStartBtn">🎙️ ابدأ التلاوة</button>
          </section>
        </div>
      `;
      document.getElementById('trBigStartBtn').onclick = () => { screen = 'choose'; render(); };
      return;
    }

    if (screen === 'choose') {
      container.innerHTML = `
        <div class="tr-wrap">
          <header class="tr-header">
            <div>
              <h2>🎙️ اختر نوع الاختبار</h2>
              <p>حدد ما تريد التدرب عليه الآن</p>
            </div>
            <div class="tr-header-actions">
              <button type="button" class="tr-btn" id="trBackToStart">← رجوع</button>
              </div>
          </header>

          <div class="tr-choose-grid">
            <button type="button" class="tr-choice-card" id="trPickMemorize">
              <span class="tr-choice-icon">🧠</span>
              <strong>اختبار الحفظ</strong>
              <p>اقرأ جزءًا من أي آية ليحدد التطبيق السورة والآية تلقائيًا، مع إخفاء الآيات ومتابعتك كلمة بكلمة واكتشاف النسيان والأخطاء.</p>
              <span class="tr-choice-cta">ابدأ اختبار الحفظ ←</span>
            </button>

            <button type="button" class="tr-choice-card" id="trPickTajweed">
              <span class="tr-choice-icon">🎵</span>
              <strong>اختبار التجويد</strong>
              <p>اختر اختبارًا شاملًا أو حكمًا معينًا (المدود، الغنة، النون الساكنة، الميم، القلقلة، مخارج الحروف) وسجّل تلاوتك.</p>
              <span class="tr-choice-cta">ابدأ اختبار التجويد ←</span>
            </button>
          </div>
        </div>
      `;
      document.getElementById('trBackToStart').onclick = () => { screen = 'start'; render(); };
      document.getElementById('trPickMemorize').onclick = () => { fsMode = 'memorize'; screen = 'memorize'; renderMemorize(); };
      document.getElementById('trPickTajweed').onclick = () => { fsMode = 'tajweed'; screen = 'memorize'; renderMemorize(); };
      return;
    }

    if (screen === 'memorize') renderMemorize();
    else renderTajweed();
  }

  // ==================== شاشة اختبار الحفظ (مصحف بالشاشة الكاملة) ====================
  let fsMode = 'memorize'; // 'memorize' | 'tajweed'
  let isNightMushaf = document.body.classList.contains('dark-mode') || localStorage.getItem('kon_tarteel_night') === '1';

  // كشف مواضع أحكام التجويد في نص الكلمة لإبرازها بلطف أثناء القراءة
  function detectTajweedRule(raw) {
    const s = String(raw || '');
    if (/(نّ|مّ)/.test(s)) return { cls: 'tj-hl-ghunnah', label: 'موضع غنة (نون أو ميم مشددة بمقدار حركتين)' };
    if (/[آٱ]|ٓ|[ٰ]/.test(s)) return { cls: 'tj-hl-madd', label: 'موضع مد (راجع مقدار المد)' };
    if (/[قطبجد]ْ/.test(s)) return { cls: 'tj-hl-qalqalah', label: 'موضع قلقلة (حرف مقلقل ساكن)' };
    if (/[ًٌٍ]|نْ/.test(s)) return { cls: 'tj-hl-noon', label: 'نون ساكنة أو تنوين (إظهار / إدغام / إقلاب / إخفاء)' };
    if (/مْ/.test(s)) return { cls: 'tj-hl-meem', label: 'ميم ساكنة (إظهار / إدغام / إخفاء شفوي)' };
    return null;
  }

  function renderMemorize() {
    ensureQuranIndex();
    const surahTitle = (ayahsData[0] && ayahsData[0].surah) ? ayahsData[0].surah.name : 'المصحف الشريف';
    const juzTitle = (ayahsData[0] && ayahsData[0].juz) ? `الجزء ${toArabicDigits(ayahsData[0].juz)}` : '';
    const pageTitle = pageLoaded ? `صفحة ${toArabicDigits(currentPage)}` : '';

    container.innerHTML = `
      <div class="tr-fs-mushaf ${isNightMushaf ? 'is-night' : ''}" id="trFsMushaf">
        <div class="tr-fs-frame">
          <div class="tr-fs-head">
            <span id="trFsSurahLbl">${pageLoaded ? surahTitle : (fsMode === 'tajweed' ? 'اختبار التجويد' : 'اختبار الحفظ')}</span>
            <span id="trFsJuzLbl" style="font-size:0.84rem;opacity:0.85;">${juzTitle}</span>
            <div class="tr-fs-head-actions">
              <button type="button" class="tr-fs-mini-btn" id="trFsEngineBtn" title="اختيار السورة ومحرك التعرّف">⚙️</button>
              <button type="button" class="tr-fs-mini-btn" id="trFsResetBtn" title="بدء سورة أخرى">↺</button>
              <button type="button" class="tr-fs-mini-btn" id="trFsNightBtn" title="تبديل وضع القراءة">${isNightMushaf ? '☀️' : '🌙'}</button>
              <button type="button" class="tr-fs-mini-btn" id="trFsCloseBtn" title="إغلاق">✕</button>
            </div>
          </div>

          <div class="tr-fs-body" id="trFsBody">
            ${pageLoaded
              ? '<div id="trAyahsFlow" class="tr-fs-flow"></div>'
              : `<div class="tr-fs-empty" id="trFsEmpty">
                   <div style="font-size:2rem;opacity:0.5;">📖</div>
                   <div>اضغط على زر الميكروفون أسفل اليمين وابدأ القراءة…</div>
                 </div>`
            }
          </div>

          ${fsMode === 'tajweed' ? `
            <div class="tr-fs-tj-legend" title="إبراز نصي استرشادي لمواضع الأحكام — التقييم الصوتي الدقيق لمخارج الحروف يحتاج نموذج ذكاء اصطناعي متخصص">
              <span><i class="tr-fs-tj-dot" style="background:#3b82f6"></i>مد</span>
              <span><i class="tr-fs-tj-dot" style="background:#10b981"></i>غنة</span>
              <span><i class="tr-fs-tj-dot" style="background:#f59e0b"></i>قلقلة</span>
              <span><i class="tr-fs-tj-dot" style="background:#8b5cf6"></i>نون/تنوين</span>
              <span><i class="tr-fs-tj-dot" style="background:#0d9488"></i>ميم</span>
            </div>` : ''}
          <div class="tr-fs-footer" id="trFsFooter">${pageTitle}</div>
        </div>

        <div id="trCandStrip" class="tr-cand-strip" ${candidateChoices.length ? '' : 'hidden'}></div>
        <div class="tr-fs-status" id="trStatusBox">${isListening ? 'أستمع إليك الآن…' : ''}</div>
        <div class="tr-engine-panel" id="trEnginePanel" hidden>
          <div class="tr-engine-card">
            <div class="tr-engine-head">
              <h3>إعدادات التلاوة واختيار السورة</h3>
              <button type="button" class="tr-fs-mini-btn" id="trEngineCloseBtn">✕</button>
            </div>
            <div class="tr-engine-field">
              <label for="trQuickSurahSel">الانتقال السريع إلى سورة</label>
              <select id="trQuickSurahSel">
                <option value="">— اختر سورة للبدء مباشرة —</option>
                ${SURAHS_META.map((s) => `<option value="${s[0]}:${s[2]}">${toArabicDigits(s[0])}. سورة ${s[1]} (ص ${toArabicDigits(s[2])})</option>`).join('')}
              </select>
            </div>
            <div class="tr-engine-actions" style="margin-bottom:0.85rem;">
              <button type="button" class="tr-engine-btn" id="trGoQuickSurahBtn">فتح السورة الآن</button>
            </div>
            <hr style="border:0;border-top:1px solid var(--border-color);margin:0.75rem 0;" />
            <div class="tr-engine-field">
              <label for="trEngineModeSel">محرك التعرّف الصوتي (بنية هجينة)</label>
              <select id="trEngineModeSel">
                <option value="auto" ${engineMode === 'auto' ? 'selected' : ''}>تلقائي (سحابة كن مع اللَّه ← Whisper محلي ← فوري خفيف)</option>
                <option value="api" ${engineMode === 'api' ? 'selected' : ''}>سحابة كن مع اللَّه المجانية (Render + Whisper Quran)</option>
                <option value="local_whisper" ${engineMode === 'local_whisper' ? 'selected' : ''}>Whisper Quran داخل المتصفح (مجاني بدون حسابات — ~102MB أول مرة)</option>
                <option value="browser" ${engineMode === 'browser' ? 'selected' : ''}>فوري خفيف (المتصفح + الفهرس المحلي)</option>
              </select>
            </div>
            <div class="tr-engine-field">
              <label for="trApiUrlInput">رابط سحابة كن مع اللَّه (Render Whisper API)</label>
              <input type="url" id="trApiUrlInput" value="${whisperApiUrl}" placeholder="https://kon-quran-api.onrender.com/transcribe" />
              <p class="tr-engine-note">الصق الرابط الذي يعطيه لك موقع Cloudflare بعد وضع كود <code>worker.js</code>، وسيشتغل فورًا لجميع المستخدمين بدون أي تحميل.</p>
            </div>
            <label class="tr-mask-toggle" style="display:flex;align-items:center;gap:0.5rem;margin-bottom:0.65rem;font-size:0.9rem;cursor:pointer;"><input type="checkbox" id="trHifzMaskChk" checked /><span>إخفاء كلمات السورة حتى يُنطق بها (تنبيه عند الخطأ/التعثر)</span></label>
            <div class="tr-engine-actions" style="margin-bottom:0.5rem;">
              <button type="button" class="tr-engine-btn is-ghost" id="trPreloadWhisperBtn">${localWhisperPipe ? '✓ نموذج Whisper جاهز محليًا' : '⬇️ خيار بديل: تحميل Whisper Quran (~102MB)'}</button>
            </div>
            <div class="tr-engine-actions">
              <button type="button" class="tr-engine-btn" id="trSaveEngineBtn">حفظ الإعدادات</button>
              <button type="button" class="tr-engine-btn is-ghost" id="trEngineCancelBtn">إغلاق</button>
            </div>
          </div>
        </div>
        <button type="button" class="tr-fs-mic-fab ${isListening ? 'is-listening' : ''}" id="trMicBtn" aria-label="الميكروفون" title="ابدأ / إيقاف التلاوة">
          ${isListening ? '⏹' : '🎙️'}
        </button>
      </div>
    `;

    document.getElementById('trFsCloseBtn').onclick = () => {
      stopListening();
      pageLoaded = false;
      isDetected = false;
      lockedSurahNum = null;
      preloadedPageNum = null;
      preloadedAyahs = null;
      detectBufferTokens = [];
      highestLoadedPage = 0;
      isAppendingPage = false;
      ayahsData = [];
      flatWords = [];
      screen = 'choose';
      render();
    };
    const rstBtn = document.getElementById('trFsResetBtn');
    if (rstBtn) {
      rstBtn.onclick = () => {
        pageLoaded = false;
        isDetected = false;
        lockedSurahNum = null;
        preloadedPageNum = null;
        preloadedAyahs = null;
        detectBufferTokens = [];
        highestLoadedPage = 0;
        isAppendingPage = false;
        ayahsData = [];
        flatWords = [];
        renderMemorize();
        if (isListening) setMemStatus('أستمع إليك… اقرأ أي آية للانتقال للسورة الجديدة', true);
      };
    }
    const engBtn = document.getElementById('trFsEngineBtn');
    const engPanel = document.getElementById('trEnginePanel');
    const engClose = document.getElementById('trEngineCloseBtn');
    const engCancel = document.getElementById('trEngineCancelBtn');
    if (engBtn && engPanel) engBtn.onclick = () => { engPanel.hidden = false; };
    if (engClose && engPanel) engClose.onclick = () => { engPanel.hidden = true; };
    if (engCancel && engPanel) engCancel.onclick = () => { engPanel.hidden = true; };
    if (engPanel) engPanel.onclick = (e) => { if (e.target === engPanel) engPanel.hidden = true; };

    const goQuickBtn = document.getElementById('trGoQuickSurahBtn');
    if (goQuickBtn) {
      goQuickBtn.onclick = async () => {
        const val = (document.getElementById('trQuickSurahSel') || {}).value || '';
        if (!val) { toast('اختر سورة من القائمة أولًا'); return; }
        const [sNum, pgNum] = val.split(':').map(Number);
        if (engPanel) engPanel.hidden = true;
        candidateChoices = [];
        const preBtn = document.getElementById('trPreloadWhisperBtn');
    if (preBtn) {
      preBtn.onclick = async () => {
        if (localWhisperPipe) { toast('نموذج Whisper Quran جاهز بالفعل ✅'); return; }
        preBtn.disabled = true;
        preBtn.textContent = 'جارٍ تحميل النموذج…';
        const ok = await ensureLocalWhisper((pct, label) => {
          preBtn.textContent = pct !== null ? `جارٍ التحميل ${pct}%…` : label;
        });
        preBtn.disabled = false;
        if (ok) {
          preBtn.textContent = '✓ نموذج Whisper جاهز محليًا';
          engineMode = 'local_whisper';
          try { localStorage.setItem(ENGINE_MODE_KEY, 'local_whisper'); } catch {}
          toast('تم تحميل Whisper Quran بنجاح — يمكنك البدء الآن!');
        } else {
          preBtn.textContent = '⬇️ إعادة محاولة تحميل Whisper';
        }
      };
    }

    renderCandidateStrip();
        lockedSurahNum = sNum;
        isDetected = true;
        detectBufferTokens = [];
        await loadPage(pgNum, sNum, 1, []);
        toast('تم فتح السورة — اضغط الميكروفون وابدأ التسميع');
      };
    }

    const saveEngBtn = document.getElementById('trSaveEngineBtn');
    if (saveEngBtn) {
      saveEngBtn.onclick = () => {
        engineMode = (document.getElementById('trEngineModeSel') || {}).value || 'auto';
        whisperApiUrl = ((document.getElementById('trApiUrlInput') || {}).value || '').trim();
        try {
          localStorage.setItem(ENGINE_MODE_KEY, engineMode);
          const maskChk = document.getElementById('trHifzMaskChk');
          if (maskChk) { hifzMaskEnabled = !!maskChk.checked; localStorage.setItem(HIZF_MASK_KEY, hifzMaskEnabled ? '1' : '0'); }
          localStorage.setItem(API_URL_KEY, whisperApiUrl);
          applyHifzMaskState();
        } catch {}
        if (engPanel) engPanel.hidden = true;
        toast('تم حفظ إعدادات محرك التلاوة');
      };
    }

    renderCandidateStrip();
    document.getElementById('trFsNightBtn').onclick = () => {
      isNightMushaf = !isNightMushaf;
      try { localStorage.setItem('kon_tarteel_night', isNightMushaf ? '1' : '0'); } catch {}
      const fs = document.getElementById('trFsMushaf');
      const btn = document.getElementById('trFsNightBtn');
      if (fs) fs.classList.toggle('is-night', isNightMushaf);
      if (btn) btn.textContent = isNightMushaf ? '☀️' : '🌙';
    };
    document.getElementById('trMicBtn').onclick = () => (isListening ? stopListening() : startListening());

    // دعم السحب الأفقي RTL (نفس قسم المصحف: اسحب يمين ← التالية، اسحب يسار ← السابقة)
    const fsBody = document.getElementById('trFsBody');
    if (fsBody) {
      let sx = 0, sy = 0;
      fsBody.addEventListener('touchstart', (e) => {
        if (!e.touches || !e.touches[0]) return;
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
      }, { passive: true });
      fsBody.addEventListener('touchend', (e) => {
        if (!pageLoaded || !e.changedTouches || !e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        if (dx > 0 && currentPage < TOTAL_PAGES) {
          loadPage(currentPage + 1, null, null, [], 'next');
        } else if (dx < 0 && currentPage > 1) {
          loadPage(currentPage - 1, null, null, [], 'prev');
        }
      }, { passive: true });
    }

    if (pageLoaded) renderPageAyahs();
  }

  function updateMemStats() {
    const accEl = document.getElementById('trStatAcc');
    const okEl = document.getElementById('trStatOk');
    const errEl = document.getElementById('trStatErr');
    const total = sessionCorrect + sessionMistakes;
    if (okEl) okEl.textContent = String(sessionCorrect);
    if (errEl) errEl.textContent = String(sessionMistakes);
    if (accEl) accEl.textContent = total > 0 ? `${Math.round((sessionCorrect / total) * 100)}%` : '—';

    const pLbl = document.getElementById('trProgLbl');
    const pPct = document.getElementById('trProgPct');
    const pFill = document.getElementById('trProgFill');
    const len = flatWords.length;
    const done = Math.min(len, cursorIndex);
    const pct = len > 0 ? Math.round((done / len) * 100) : 0;
    if (pLbl) pLbl.textContent = `${done} / ${len} كلمة`;
    if (pPct) pPct.textContent = `${pct}%`;
    if (pFill) pFill.style.width = `${pct}%`;
  }

  function setMemStatus(msg, live = false) {
    const box = document.getElementById('trStatusBox');
    if (!box) return;
    box.textContent = msg;
    box.classList.toggle('is-live', live);
  }

  // إزالة الاستعاذة والبسملة المكررة لتجنب التباس التعرّف بين السور
  // ==================== فهرس قرآني محلي فائق السرعة (< 1ms لكل بحث) ====================
  let quranIndex = null;
  let quranBigramMap = null;
  let quranIndexPromise = null;

  function ensureQuranIndex() {
    if (quranIndex && quranBigramMap) return Promise.resolve(true);
    if (quranIndexPromise) return quranIndexPromise;
    quranIndexPromise = (async () => {
      try {
        const res = await fetch('https://api.alquran.cloud/v1/quran/quran-simple-clean');
        if (!res.ok) return false;
        const json = await res.json();
        const surahs = json && json.data && Array.isArray(json.data.surahs) ? json.data.surahs : [];
        if (!surahs.length) return false;

        const idx = [];
        const bgMap = new Map();
        surahs.forEach((s) => {
          (s.ayahs || []).forEach((ay) => {
            const norms = String(ay.text || '').split(/\s+/).map(normalizeArabic).filter(Boolean);
            const id = idx.length;
            idx.push({
              s: s.number,
              sn: s.name,
              a: ay.numberInSurah,
              p: ay.page || 1,
              norms
            });
            for (let i = 0; i < norms.length - 1; i++) {
              const key = norms[i] + ' ' + norms[i + 1];
              let list = bgMap.get(key);
              if (!list) { list = []; bgMap.set(key, list); }
              if (list[list.length - 1] !== id) list.push(id);
            }
          });
        });

        quranIndex = idx;
        quranBigramMap = bgMap;
        return true;
      } catch {
        quranIndexPromise = null;
        return false;
      }
    })();
    return quranIndexPromise;
  }

  function stripIntroPhrases(tokens) {
    let arr = tokens.slice();
    const startsWithPhrase = (list, phrase) => {
      const p = phrase.split(' ');
      if (list.length < p.length) return 0;
      for (let i = 0; i < p.length; i++) {
        if (normalizeArabic(list[i]) !== p[i]) return 0;
      }
      return p.length;
    };
    const cut1 = startsWithPhrase(arr, 'اعوذ بالله من الشيطان الرجيم');
    if (cut1) arr = arr.slice(cut1);
    const cut2 = startsWithPhrase(arr, 'بسم الله الرحمن الرحيم') || startsWithPhrase(arr, 'بسم الله');
    if (cut2) arr = arr.slice(cut2);
    const cut3 = startsWithPhrase(arr, 'قال الله تعالي');
    if (cut3) arr = arr.slice(cut3);
    return arr;
  }

  function scoreAyahNorms(cNorms, spokenNorms) {
    if (!cNorms.length || !spokenNorms.length) return { score: 0, run: 0 };
    let bestRun = 0;
    for (let i = 0; i < cNorms.length; i++) {
      for (let s = 0; s < spokenNorms.length; s++) {
        let run = 0;
        for (let j = 0; (i + j) < cNorms.length && (s + j) < spokenNorms.length; j++) {
          if (isFuzzyMatch(cNorms[i + j], spokenNorms[s + j])) run += 1;
          else break;
        }
        if (run > bestRun) bestRun = run;
      }
    }
    let hitCount = 0;
    spokenNorms.forEach((sn) => {
      if (sn.length >= 2 && cNorms.some((cn) => isFuzzyMatch(cn, sn))) hitCount += 1;
    });
    return { score: bestRun * 18 + hitCount * 4, run: bestRun };
  }

  function detectFromLocalIndex(spokenNorms) {
    if (!quranIndex || !quranBigramMap || spokenNorms.length < 2) return null;
    const hitCounts = new Map();
    for (let i = 0; i < spokenNorms.length - 1; i++) {
      const key = spokenNorms[i] + ' ' + spokenNorms[i + 1];
      const ids = quranBigramMap.get(key);
      if (ids) {
        for (let k = 0; k < ids.length; k++) {
          const id = ids[k];
          hitCounts.set(id, (hitCounts.get(id) || 0) + 1);
        }
      }
    }
    if (!hitCounts.size) return null;

    // أخذ أفضل 40 مرشحًا فقط لتسريع الحساب إلى أقل من 1 ملي ثانية
    const topIds = Array.from(hitCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 40)
      .map((e) => e[0]);

    let bestItem = null;
    let bestScore = 0;
    let bestRun = 0;
    let closeCount = 0;

    topIds.forEach((id) => {
      const item = quranIndex[id];
      const { score, run } = scoreAyahNorms(item.norms, spokenNorms);
      if (run >= 2) closeCount += 1;
      if (score > bestScore) {
        bestScore = score;
        bestRun = run;
        bestItem = item;
      }
    });

    // جمع أفضل المرشحين المتقاربين لعرض المتشابهات بدل التخمين الخاطئ
    const scoredList = topIds.map((id) => {
      const item = quranIndex[id];
      const { score, run } = scoreAyahNorms(item.norms, spokenNorms);
      return { item, score, run };
    }).sort((a, b) => b.score - a.score);

    const uniqueCands = [];
    const seenSurahs = new Set();
    for (const sc of scoredList) {
      if (sc.run >= 2 && !seenSurahs.has(`${sc.item.s}:${sc.item.a}`)) {
        seenSurahs.add(`${sc.item.s}:${sc.item.a}`);
        uniqueCands.push({
          surahNum: sc.item.s,
          surahName: sc.item.sn,
          ayahNum: sc.item.a,
          pageNum: sc.item.p,
          score: sc.score,
          run: sc.run
        });
      }
      if (uniqueCands.length >= 3) break;
    }

    if (bestItem && (bestRun >= 3 || (closeCount === 1 && bestRun >= 2) || bestScore >= 48)) {
      // إذا كان هناك مرشح ثانٍ قريب جدًا، نعرض المتشابهات للاختيار بلمسة بدل التخمين
      if (uniqueCands.length >= 2 && (uniqueCands[0].score - uniqueCands[1].score) <= 12) {
        return { ambiguous: true, candidates: uniqueCands };
      }
      return {
        surahNum: bestItem.s,
        surahName: bestItem.sn,
        ayahNum: bestItem.a,
        pageNum: bestItem.p
      };
    }
    if (uniqueCands.length >= 2) {
      return { ambiguous: true, candidates: uniqueCands };
    }
    return null;
  }

  function renderCandidateStrip() {
    const strip = document.getElementById('trCandStrip');
    if (!strip) return;
    if (!candidateChoices.length) { strip.hidden = true; strip.innerHTML = ''; return; }
    strip.hidden = false;
    strip.innerHTML = `
      <div class="tr-cand-title">آيات متشابهة — اختر السورة الصحيحة بلمسة:</div>
      ${candidateChoices.map((c, i) => `
        <button type="button" class="tr-cand-btn" data-candidx="${i}">${c.surahName} • آية ${toArabicDigits(c.ayahNum)}</button>
      `).join('')}
    `;
    strip.querySelectorAll('[data-candidx]').forEach((btn) => {
      btn.onclick = async () => {
        const c = candidateChoices[Number(btn.dataset.candidx)];
        if (!c) return;
        candidateChoices = [];
        renderCandidateStrip();
        lockedSurahNum = c.surahNum;
        isDetected = true;
        detectBufferTokens = [];
        setMemStatus(`${c.surahName} • آية ${toArabicDigits(c.ayahNum)}`, true);
        await loadPage(c.pageNum, c.surahNum, c.ayahNum, []);
      };
    });
  }

  async function autoDetectSurahAndAyah(spokenText, isFinal = false) {
    if (isSearchingMatch || isDetected) return;
    const rawTokens = spokenText
      .trim()
      .split(/\s+/)
      .map((w) => w.replace(/[^\u0621-\u064A]/g, ''))
      .filter((w) => w.length >= 2);

    const cleaned = stripIntroPhrases(rawTokens);
    if (isFinal) {
      cleaned.forEach((t) => {
        if (detectBufferTokens[detectBufferTokens.length - 1] !== t) {
          detectBufferTokens.push(t);
        }
      });
      if (detectBufferTokens.length > 14) detectBufferTokens = detectBufferTokens.slice(-14);
    }

    const combined = isFinal ? detectBufferTokens : [...detectBufferTokens, ...cleaned];
    const windowTokens = [];
    combined.forEach((t) => { if (windowTokens[windowTokens.length - 1] !== t) windowTokens.push(t); });
    const activeTokens = windowTokens.slice(-14);

    if (activeTokens.length < 3) {
      setMemStatus('أستمع إليك… اقرأ 3 كلمات من الآية لتحديد السورة فورًا', true);
      return;
    }

    const spokenNorms = activeTokens.map(normalizeArabic).filter(Boolean);

    // 1) بحث فوري محلي (< 1ms) إن كان الفهرس جاهزًا
    if (quranIndex && quranBigramMap) {
      const hit = detectFromLocalIndex(spokenNorms);
      if (hit && hit.ambiguous) {
        candidateChoices = hit.candidates;
        renderCandidateStrip();
        setMemStatus('وُجدت آيات متشابهة — اختر السورة أو واصل القراءة', true);
      } else if (hit) {
        candidateChoices = [];
        renderCandidateStrip();
        lockedSurahNum = hit.surahNum;
        isDetected = true;
        detectBufferTokens = [];
        setMemStatus(`${hit.surahName} • آية ${toArabicDigits(hit.ayahNum)}`, true);
        await loadPage(hit.pageNum, hit.surahNum, hit.ayahNum, activeTokens);
      } else {
        applyHifzMaskState(); setMemStatus('اختر السورة يدويًا من الإعدادات ⚙️ — الكلمات تبقى مخفية حتى تُنطق', true);
      }
      return;
    }

    // 2) بدء تحميل الفهرس المحلي في الخلفية فورًا، والبحث السريع المؤقت عبر API
    ensureQuranIndex();
    if (!isFinal && activeTokens.length < 4) return;

    isSearchingMatch = true;
    setMemStatus('جارٍ تحديد السورة والآية…', true);
    try {
      const q = activeTokens.slice(-4).join(' ');
      const res = await fetch(`https://api.alquran.cloud/v1/search/${encodeURIComponent(q)}/all/quran-simple-clean`);
      if (res.ok) {
        const json = await res.json();
        const matches = (json.data && Array.isArray(json.data.matches)) ? json.data.matches : [];
        let bestMatch = null;
        let bestScore = 0;
        let bestRun = 0;
        matches.slice(0, 20).forEach((m) => {
          const cNorms = String(m.text || '').split(/\s+/).map(normalizeArabic).filter(Boolean);
          const { score, run } = scoreAyahNorms(cNorms, spokenNorms);
          let sc = score + (matches.length === 1 && run >= 2 ? 25 : 0);
          if (sc > bestScore) { bestScore = sc; bestRun = run; bestMatch = m; }
        });
        if (bestMatch && (bestRun >= 3 || (matches.length === 1 && bestRun >= 2))) {
          const ayahRes = await fetch(`https://api.alquran.cloud/v1/ayah/${bestMatch.surah.number}:${bestMatch.numberInSurah}`);
          const ayahJson = await ayahRes.json();
          const pageNum = (ayahJson.data && ayahJson.data.page) || 1;
          lockedSurahNum = bestMatch.surah.number;
          isDetected = true;
          detectBufferTokens = [];
          setMemStatus(`${bestMatch.surah.name} • آية ${toArabicDigits(bestMatch.numberInSurah)}`, true);
          await loadPage(pageNum, bestMatch.surah.number, bestMatch.numberInSurah, activeTokens);
          return;
        }
      }
      setMemStatus('واصل القراءة لتثبيت السورة الصحيحة…', true);
    } catch {
      setMemStatus('تحقق من الاتصال بالإنترنت للتعرّف التلقائي على الآيات');
    } finally {
      isSearchingMatch = false;
    }
  }

  // تحميل مسبق للصفحة التالية في الخلفية لقلب فوري مع التلاوة بدون أي تقطع
  async function preloadNextPage(nextPageNum) {
    if (nextPageNum > TOTAL_PAGES || preloadedPageNum === nextPageNum) return;
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/page/${nextPageNum}/ar.alafasy`);
      if (!res.ok) return;
      const json = await res.json();
      if (json && json.data && Array.isArray(json.data.ayahs)) {
        preloadedPageNum = nextPageNum;
        preloadedAyahs = json.data.ayahs;
      }
    } catch {}
  }

  // إضافة الصفحة التالية أسفل الصفحة الحالية (مصحف صفحات متتابعة بدون تقليب مفاجئ)
  async function appendNextPage() {
    const nextPg = highestLoadedPage + 1;
    if (isAppendingPage || nextPg > TOTAL_PAGES || !pageLoaded) return;
    isAppendingPage = true;
    try {
      let nextAyahs = [];
      if (preloadedPageNum === nextPg && Array.isArray(preloadedAyahs) && preloadedAyahs.length) {
        nextAyahs = preloadedAyahs;
        preloadedPageNum = null;
        preloadedAyahs = null;
      } else {
        const res = await fetch(`https://api.alquran.cloud/v1/page/${nextPg}/ar.alafasy`);
        if (!res.ok) return;
        const json = await res.json();
        nextAyahs = (json.data && Array.isArray(json.data.ayahs)) ? json.data.ayahs : [];
      }
      if (!nextAyahs.length) return;

      highestLoadedPage = nextPg;
      currentPage = nextPg;
      lastPage = nextPg;
      try { localStorage.setItem(LAST_PAGE_KEY, String(nextPg)); } catch {}

      const fLbl = document.getElementById('trFsFooter');
      if (fLbl) fLbl.textContent = `صفحة ${toArabicDigits(nextPg)}`;

      const baseAyahOffset = ayahsData.length;
      ayahsData = ayahsData.concat(nextAyahs);

      nextAyahs.forEach((ayah, localIdx) => {
        const aIdx = baseAyahOffset + localIdx;
        const surahNum = ayah.surah ? ayah.surah.number : 1;
        let text = String(ayah.text || '').trim();
        if (surahNum !== 1 && surahNum !== 9 && ayah.numberInSurah === 1) {
          text = text.replace(/^بِسْمِ\s+اللَّهِ\s+الرَّحْمَٰنِ\s+الرَّحِيمِ\s*/u, '');
        }
        text.split(/\s+/).filter(Boolean).forEach((w, wIdx) => {
          flatWords.push({
            id: `${surahNum}-${ayah.numberInSurah}-${wIdx}`,
            raw: w,
            norm: normalizeArabic(w),
            surahNum,
            surahName: ayah.surah ? ayah.surah.name : '',
            page: nextPg,
            ayahIndex: aIdx,
            ayahNum: ayah.numberInSurah,
            audioUrl: ayah.audio || `https://everyayah.com/data/Alafasy_128kbps/${String(surahNum).padStart(3, '0')}${String(ayah.numberInSurah).padStart(3, '0')}.mp3`,
            revealed: false,
            checkedOk: false,
            mistakeNow: false
          });
        });
      });

      renderPageAyahs();
      // تجهيز الصفحة التي تليها في الخلفية فورًا
      if (nextPg < TOTAL_PAGES) preloadNextPage(nextPg + 1);
    } catch {} finally {
      isAppendingPage = false;
    }
  }

  async function loadPage(pageNum, targetSurah = null, targetAyah = null, initialTokens = [], slideDir = '') {
    const clamped = Math.max(1, Math.min(TOTAL_PAGES, Number(pageNum) || 1));
    currentPage = clamped;
    highestLoadedPage = clamped;
    lastPage = clamped;
    try { localStorage.setItem(LAST_PAGE_KEY, String(clamped)); } catch {}
    pageLoaded = true;
    isDetected = true;

    try {
      if (preloadedPageNum === clamped && Array.isArray(preloadedAyahs) && preloadedAyahs.length) {
        ayahsData = preloadedAyahs;
        preloadedPageNum = null;
        preloadedAyahs = null;
      } else {
        const res = await fetch(`https://api.alquran.cloud/v1/page/${clamped}/ar.alafasy`);
        if (!res.ok) throw new Error('Network');
        const json = await res.json();
        ayahsData = json.data.ayahs || [];
      }
      const juz = ayahsData[0] ? ayahsData[0].juz : 1;
      const sName = ayahsData[0] && ayahsData[0].surah ? ayahsData[0].surah.name : 'المصحف الشريف';
      const sLbl = document.getElementById('trFsSurahLbl');
      const jLbl = document.getElementById('trFsJuzLbl');
      const fLbl = document.getElementById('trFsFooter');
      const bodyEl = document.getElementById('trFsBody');
      if (sLbl) sLbl.textContent = sName;
      if (jLbl) jLbl.textContent = `الجزء ${toArabicDigits(juz)}`;
      if (fLbl) fLbl.textContent = `صفحة ${toArabicDigits(clamped)}`;
      if (bodyEl && !document.getElementById('trAyahsFlow')) {
        bodyEl.innerHTML = '<div id="trAyahsFlow" class="tr-fs-flow"></div>';
      }
    } catch {
      toast('تعذّر تحميل صفحة المصحف');
      return;
    }

    flatWords = [];
    cursorIndex = 0;
    ayahsData.forEach((ayah, aIdx) => {
      const surahNum = ayah.surah ? ayah.surah.number : 1;
      let text = String(ayah.text || '').trim();
      if (surahNum !== 1 && surahNum !== 9 && ayah.numberInSurah === 1) {
        text = text.replace(/^بِسْمِ\s+اللَّهِ\s+الرَّحْمَٰنِ\s+الرَّحِيمِ\s*/u, '');
      }
      const isBefore = targetSurah !== null && targetAyah !== null &&
        (surahNum < targetSurah || (surahNum === targetSurah && ayah.numberInSurah < targetAyah));
      text.split(/\s+/).filter(Boolean).forEach((w, wIdx) => {
        flatWords.push({
          id: `${surahNum}-${ayah.numberInSurah}-${wIdx}`,
          raw: w,
          norm: normalizeArabic(w),
          surahNum,
          surahName: ayah.surah ? ayah.surah.name : '',
          page: clamped,
          ayahIndex: aIdx,
          ayahNum: ayah.numberInSurah,
          audioUrl: ayah.audio || `https://everyayah.com/data/Alafasy_128kbps/${String(surahNum).padStart(3, '0')}${String(ayah.numberInSurah).padStart(3, '0')}.mp3`,
          revealed: isBefore,
          checkedOk: isBefore,
          mistakeNow: false
        });
      });
    });

    while (cursorIndex < flatWords.length && flatWords[cursorIndex].checkedOk) cursorIndex += 1;
    initialTokens.forEach((tok) => {
      const nt = normalizeArabic(tok);
      if (cursorIndex < flatWords.length && isFuzzyMatch(flatWords[cursorIndex].norm, nt)) {
        flatWords[cursorIndex].revealed = true;
        flatWords[cursorIndex].checkedOk = true;
        cursorIndex += 1;
        sessionCorrect += 1;
      }
    });

    renderPageAyahs();
    updateMemStats();
    const bEl = document.getElementById('trFsBody');
    if (bEl) {
      bEl.scrollTop = 0;
      if (slideDir === 'next' || slideDir === 'prev') {
        bEl.classList.remove('tr-slide-next', 'tr-slide-prev');
        void bEl.offsetWidth;
        bEl.classList.add(slideDir === 'next' ? 'tr-slide-next' : 'tr-slide-prev');
      }
    }
    if (clamped < TOTAL_PAGES) preloadNextPage(clamped + 1);
  }

  function getHistCls(id) {
    const rec = mistakesMap[id];
    if (!rec || rec.score <= 0) return '';
    return rec.score >= 3 ? 'hist-3' : rec.score === 2 ? 'hist-2' : 'hist-1';
  }
  function recordMistake(w) {
    const prev = mistakesMap[w.id] || { id: w.id, word: w.raw, surahName: w.surahName, ayah: w.ayahNum, page: w.page, audioUrl: w.audioUrl, score: 0 };
    mistakesMap[w.id] = { ...prev, score: Math.min(5, (prev.score || 0) + 1) };
    sessionMistakes += 1;
    saveMistakes();
    updateMemStats();
    renderMistakesHistory();
  }
  function fadeMistake(w) {
    const rec = mistakesMap[w.id];
    if (!rec) return;
    rec.score = Math.max(0, rec.score - 1);
    if (rec.score === 0) delete mistakesMap[w.id];
    saveMistakes();
    renderMistakesHistory();
  }

  function renderPageAyahs() {
    const flow = document.getElementById('trAyahsFlow');
    if (!flow) return;
    flow.innerHTML = '';
    let lastAyahIdx = -1;
    let lastSurah = -1;
    let lastPageSeen = flatWords.length ? flatWords[0].page : currentPage;

    flatWords.forEach((w, idx) => {
      if (w.page && w.page !== lastPageSeen) {
        if (lastAyahIdx !== -1 && idx > 0 && flatWords[idx - 1].ayahIndex !== w.ayahIndex) {
          const e = document.createElement('span');
          e.className = 'tr-fs-ayah-num';
          e.textContent = toArabicDigits(flatWords[idx - 1].ayahNum);
          flow.appendChild(e);
        }
        const div = document.createElement('div');
        div.className = 'tr-fs-page-divider';
        div.textContent = `صفحة ${toArabicDigits(w.page)}`;
        flow.appendChild(div);
        lastPageSeen = w.page;
        // Update header juz/surah label gracefully as pages progress
        const fLbl = document.getElementById('trFsFooter');
        if (fLbl && w.page >= currentPage) fLbl.textContent = `صفحة ${toArabicDigits(w.page)}`;
      }
      if (w.surahNum !== lastSurah) {
        if (lastAyahIdx !== -1) {
          const e = document.createElement('span');
          e.className = 'tr-fs-ayah-num';
          e.textContent = toArabicDigits(flatWords[idx - 1].ayahNum);
          flow.appendChild(e);
        }
        const b = document.createElement('div');
        b.className = 'tr-fs-surah-banner';
        b.style.marginTop = lastSurah === -1 ? '0' : '0.9rem';
        b.innerHTML = `<h3>${w.surahName}</h3>`;
        flow.appendChild(b);
        if (w.ayahNum === 1 && w.surahNum !== 1 && w.surahNum !== 9) {
          const p = document.createElement('p');
          p.className = 'tr-fs-basmalah';
          p.textContent = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
          flow.appendChild(p);
        }
        lastSurah = w.surahNum;
        lastAyahIdx = w.ayahIndex;
      } else if (w.ayahIndex !== lastAyahIdx) {
        const e = document.createElement('span');
        e.className = 'tr-fs-ayah-num';
        e.textContent = toArabicDigits(flatWords[idx - 1].ayahNum);
        flow.appendChild(e);
        lastAyahIdx = w.ayahIndex;
      }

      const sp = document.createElement('span');
      const stateCls = w.mistakeNow ? 'is-mistake' : w.uncertain ? 'is-uncertain' : (w.revealed || w.checkedOk) ? 'is-revealed' : 'is-hidden';
      const tjRule = (fsMode === 'tajweed' && (w.revealed || w.checkedOk)) ? detectTajweedRule(w.raw) : null;
      sp.className = `tr-fs-word ${stateCls} ${tjRule ? tjRule.cls : ''}`;
      if (tjRule) sp.title = tjRule.label;
      sp.textContent = w.raw;
      sp.onclick = () => {
        if (!w.revealed) {
          w.revealed = true;
          w.checkedOk = true;
          sessionCorrect += 1;
          fadeMistake(w);
          while (cursorIndex < flatWords.length && flatWords[cursorIndex].revealed) cursorIndex += 1;
          updateMemStats();
          renderPageAyahs();
          checkComplete();
        } else {
          if (fsMode === 'tajweed') {
            const tr = detectTajweedRule(w.raw);
            if (tr) toast(tr.label);
          }
          if (w.uncertain) {
            toast(w.mistakeReason || 'كلمة غير مؤكدة — تم اعتبارها صحيحة');
            w.uncertain = false;
            w.checkedOk = true;
            w.mistakeNow = false;
            w.mistakeReason = '';
            renderPageAyahs();
            return;
          }
          if (w.mistakeNow && w.mistakeReason) {
            toast(`سبب العلامة الحمراء: ${w.mistakeReason} — اضغط مجددًا لإزالتها`);
            w.mistakeReason = '';
            return;
          }
          w.mistakeNow = !w.mistakeNow;
          if (w.mistakeNow) {
            w.mistakeReason = 'محدّدة يدويًا للمراجعة';
            playErrorBeep();
            recordMistake(w);
          }
          renderPageAyahs();
        }
      };
      flow.appendChild(sp);
    });

    if (flatWords.length) {
      const e = document.createElement('span');
      e.className = 'tr-fs-ayah-num';
      e.textContent = toArabicDigits(flatWords[flatWords.length - 1].ayahNum);
      flow.appendChild(e);
    }
  }

  function renderMistakesHistory() {
    const list = document.getElementById('trHistoryList');
    const cnt = document.getElementById('trMisCount');
    if (!list) return;
    const entries = Object.values(mistakesMap).sort((a, b) => (b.score || 0) - (a.score || 0));
    if (cnt) cnt.textContent = String(entries.length);
    list.innerHTML = '';
    if (!entries.length) {
      list.innerHTML = '<p class="tr-empty-note">لا توجد أخطاء مسجلة حاليًا — بارك اللَّه في حفظك 🌿</p>';
      return;
    }
    entries.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'tr-mistake-item';
      row.innerHTML = `
        <div>
          <span class="tr-mistake-word">${item.word}</span>
          <span class="tr-mistake-meta">${item.surahName || ''} • آية ${item.ayah || ''}${item.page ? ` • ص ${item.page}` : ''} • ×${item.score || 1}</span>
        </div>
        <div class="tr-mistake-actions">
          <button type="button" class="tr-icon-btn" data-play="1" title="استماع">🔊</button>
          ${item.page ? '<button type="button" class="tr-icon-btn" data-go="1" title="للصفحة">📖</button>' : ''}
          <button type="button" class="tr-icon-btn" data-del="1" title="حذف">✕</button>
        </div>`;
      row.querySelector('[data-play]').onclick = () => {
        if (previewAudio) previewAudio.pause();
        previewAudio = new Audio(item.audioUrl);
        previewAudio.play().catch(() => toast('تعذّر تشغيل صوت الآية'));
      };
      const go = row.querySelector('[data-go]');
      if (go) go.onclick = () => loadPage(item.page);
      row.querySelector('[data-del]').onclick = () => {
        const k = item.id || Object.keys(mistakesMap).find((x) => mistakesMap[x] === item);
        if (k) delete mistakesMap[k];
        saveMistakes();
        renderMistakesHistory();
        if (pageLoaded) renderPageAyahs();
      };
      list.appendChild(row);
    });
  }

  function revealHint() {
    if (!pageLoaded || cursorIndex >= flatWords.length) return;
    flatWords[cursorIndex].revealed = true;
    flatWords[cursorIndex].checkedOk = true;
    cursorIndex += 1;
    while (cursorIndex < flatWords.length && flatWords[cursorIndex].revealed) cursorIndex += 1;
    renderPageAyahs();
    updateMemStats();
    checkComplete();
  }

  let autoFlipping = false;
  function checkComplete() {
    if (!flatWords.length || autoFlipping) return;
    const remaining = flatWords.length - cursorIndex;
    if (remaining <= 1 && currentPage < TOTAL_PAGES) {
      autoFlipping = true;
      const nextPg = currentPage + 1;
      setTimeout(async () => {
        await loadPage(nextPg, null, null, [], 'next');
        autoFlipping = false;
      }, 260);
    } else if (remaining <= 0 && currentPage >= TOTAL_PAGES) {
      stopListening();
      toast('ما شاء اللَّه! أتممت المصحف كاملًا 🌟');
    }
  }

  
  function applyHifzMaskState() {
    const sheet = document.getElementById('trSheet') || document.getElementById('view-tarteel');
    if (!sheet) return;
    sheet.classList.toggle('is-hifz-masked', !!hifzMaskEnabled);
    const chk = document.getElementById('trHifzMaskChk');
    if (chk) chk.checked = !!hifzMaskEnabled;
  }

  function revealMatchedWordsUpTo(idx) {
    const words = Array.from(document.querySelectorAll('#trMushafBody .tr-word'));
    words.forEach((el, i) => {
      if (i <= idx) {
        el.classList.add('is-revealed');
        el.classList.remove('is-hidden-word', 'is-miss-alert');
      }
    });
  }

  function triggerMissAlert(targetEl, reasonText) {
    if (!targetEl) return;
    targetEl.classList.remove('is-revealed');
    targetEl.classList.add('is-hidden-word', 'is-miss-alert');
    setTimeout(() => targetEl.classList.remove('is-miss-alert'), 1400);
    toast(reasonText || 'لم تُطابق الكلمة — أعد التلاوة أو اضغط لإظهارها');
  }

  function processSpoken(text, resultIdx, isFinal = false) {
    if (!isDetected || !pageLoaded) { autoDetectSurahAndAyah(text, isFinal); return; }
    setMemStatus(`سمعتُ: «${text}»`, true);
    const toks = text.split(/\s+/).map(normalizeArabic).filter(Boolean);
    if (resultIdx !== lastResultIdx) { lastResultIdx = resultIdx; consumedInResult = 0; }
    const fresh = toks.slice(consumedInResult);
    if (!fresh.length) return;

    let advanced = 0;
    for (let ti = 0; ti < fresh.length; ti++) {
      if (cursorIndex >= flatWords.length) break;
      const tok = fresh[ti];
      const exp = flatWords[cursorIndex];

      // 1) مطابقة مباشرة مع الكلمة الحالية فقط
      if (isFuzzyMatch(exp.norm, tok, false)) {
        exp.revealed = true; exp.checkedOk = true; exp.mistakeNow = false; exp.mistakeReason = '';
        sessionCorrect += 1; fadeMistake(exp);
        cursorIndex += 1;
        advanced += 1;
        while (cursorIndex < flatWords.length && flatWords[cursorIndex].checkedOk) cursorIndex += 1;
        continue;
      }

      // 2) أثناء التعرّف المؤقت (interim) لا نقفز للأمام أبدًا ولا نضع أي علامة حمراء
      if (!isFinal) break;

      // 3) بعد انتهاء الجملة فقط (isFinal): تحقق من تخطّي كلمة أو كلمتين كحد أقصى بثقة عالية
      let jumped = false;
      for (let skip = 1; skip <= 2; skip++) {
        const targetIdx = cursorIndex + skip;
        if (targetIdx >= flatWords.length) break;
        const targetWord = flatWords[targetIdx];
        const nextTok = fresh[ti + 1] || '';
        const pairMatch = nextTok && (targetIdx + 1 < flatWords.length) &&
          isFuzzyMatch(targetWord.norm, tok) &&
          isFuzzyMatch(flatWords[targetIdx + 1].norm, nextTok);
        const exactSingleSkip = (skip === 1) && targetWord.norm.length >= 3 && (targetWord.norm === tok);

        if (pairMatch || exactSingleSkip) {
          for (let k = 0; k < skip; k++) {
            const missed = flatWords[cursorIndex + k];
            if (!missed.checkedOk) {
              missed.revealed = true;
              missed.uncertain = true;
              missed.mistakeNow = false;
              missed.mistakeReason = `لم تُلتقط «${missed.raw}» بوضوح (سُمعت: «${tok}») — اضغط لتأكيد قراءتك أو تحديدها كخطأ`;
            }
          }
          playErrorBeep();
          targetWord.revealed = true;
          targetWord.checkedOk = true;
          targetWord.mistakeNow = false;
          targetWord.mistakeReason = '';
          sessionCorrect += 1;
          cursorIndex = targetIdx + 1;
          advanced += 1;
          while (cursorIndex < flatWords.length && flatWords[cursorIndex].checkedOk) cursorIndex += 1;
          jumped = true;
          break;
        }
      }
      if (!jumped) {
        // إذا لم نجد تطابقًا مؤكدًا، نبقى في مكاننا ولا نسبق المستخدم
        break;
      }
    }

    if (isFinal) {
      consumedInResult = toks.length;
    } else if (advanced > 0) {
      consumedInResult += advanced;
    }

    // تحميل مسبق للصفحة التالية عند تجاوز 55% من آخر صفحة محمّلة
    const loadedRatio = flatWords.length ? (cursorIndex / flatWords.length) : 0;
    if (loadedRatio >= 0.55 && currentPage < TOTAL_PAGES) {
      preloadNextPage(currentPage + 1);
    }

    // تحديث اسم السورة والصفحة في الرأس والتذييل
    if (cursorIndex > 0 && flatWords[cursorIndex - 1]) {
      const curW = flatWords[Math.min(cursorIndex, flatWords.length - 1)];
      const sLbl = document.getElementById('trFsSurahLbl');
      const fLbl = document.getElementById('trFsFooter');
      if (sLbl && curW.surahName) sLbl.textContent = curW.surahName;
      if (fLbl && curW.page) fLbl.textContent = `صفحة ${toArabicDigits(curW.page)}`;
    }

    updateMemStats();
    renderPageAyahs();
    checkComplete();

    // تمرير تلقائي سلس نحو آخر كلمة ظهرت بعد إعادة الرسم
    const bodyEl = document.getElementById('trFsBody');
    const revealedEls = bodyEl ? bodyEl.querySelectorAll('.tr-fs-word.is-revealed, .tr-fs-word.is-mistake') : [];
    const lastEl = revealedEls.length ? revealedEls[revealedEls.length - 1] : null;
    if (lastEl) lastEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function syncMicUI() {
    const b = document.getElementById('trMicBtn');
    if (b) {
      b.classList.toggle('is-listening', isListening);
      b.textContent = isListening ? '⏹' : '🎙️';
    }
    if (!isListening) setMemStatus('', false);
  }

  let apiChunkTimer = null;

  function pickAudioMime() {
    const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    for (const m of candidates) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(m)) return m;
    }
    return '';
  }

  function sendApiAudioBlob(blob, mime) {
    if (!blob || blob.size < 1000 || !isListening || apiSending) return;
    apiSending = true;
    const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
    const fd = new FormData();
    fd.append('audio', blob, `chunk.${ext}`);
    fetch(whisperApiUrl, { method: 'POST', body: fd })
      .then(async (res) => {
        if (!res.ok) {
          const errTxt = await res.text().catch(() => '');
          console.warn('Whisper Cloud error:', res.status, errTxt.slice(0, 220));
          if (res.status === 429) {
            stopApiListening();
            toast('انتهت حصة Groq اليومية المجانية — تم التحويل تلقائيًا للوضع الفوري');
            startBrowserListening();
          }
          return;
        }
        const data = await res.json();
        const txt = (data && (data.text || data.transcript) || '').trim();
        if (txt) processSpoken(txt, Date.now(), true);
      })
      .catch((err) => {
        console.warn('Whisper Cloud network error:', err);
        stopApiListening();
        toast('تعذّر الاتصال بخادم Whisper — تم التحويل تلقائيًا للوضع الفوري');
        startBrowserListening();
      })
      .finally(() => {
        apiSending = false;
      });
  }

  function recordNextApiChunk() {
    if (!isListening || !apiStream) return;
    const mime = pickAudioMime();
    const opts = mime ? { mimeType: mime } : undefined;
    const parts = [];
    let rec;
    try {
      rec = new MediaRecorder(apiStream, opts);
    } catch {
      rec = new MediaRecorder(apiStream);
    }
    apiRec = rec;
    rec.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) parts.push(ev.data);
    };
    rec.onstop = () => {
      if (parts.length && isListening) {
        const type = rec.mimeType || mime || 'audio/webm';
        const fullBlob = new Blob(parts, { type });
        sendApiAudioBlob(fullBlob, type);
      }
      if (isListening && apiStream) {
        recordNextApiChunk();
      }
    };
    rec.start();
    apiChunkTimer = setTimeout(() => {
      if (rec && rec.state === 'recording') {
        try { rec.stop(); } catch {}
      }
    }, 2600);
  }

  async function startApiListening() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('المتصفح لا يدعم تسجيل الميكروفون — سيتم استخدام الوضع الفوري');
      return false;
    }
    try {
      apiStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      isListening = true;
      activeEngineLabel = 'Groq Whisper';
      syncMicUI();
      setMemStatus('متصل بسحابة كن مع اللَّه — ابدأ التلاوة الآن…', true);
      recordNextApiChunk();
      return true;
    } catch {
      toast('تعذّر تشغيل الميكروفون — تأكد من منح الإذن');
      return false;
    }
  }

  function stopApiListening() {
    if (apiChunkTimer) {
      clearTimeout(apiChunkTimer);
      apiChunkTimer = null;
    }
    if (apiRec && apiRec.state !== 'inactive') {
      try { apiRec.stop(); } catch {}
    }
    apiRec = null;
    if (apiStream) {
      try { apiStream.getTracks().forEach((t) => t.stop()); } catch {}
      apiStream = null;
    }
    apiSending = false;
  }

  // ==================== Whisper Quran داخل المتصفح (Transformers.js + WASM، بدون سيرفر) ====================
  function ensureLocalWhisper(onProgress) {
    if (localWhisperPipe) return Promise.resolve(localWhisperPipe);
    if (localWhisperPromise) return localWhisperPromise;
    localWhisperLoading = true;
    localWhisperPromise = (async () => {
      try {
        if (onProgress) onProgress(null, 'جارٍ تهيئة محرك Whisper Quran…');
        setMemStatus('جارٍ تحميل محرك Whisper Quran داخل المتصفح…', true);
        const mod = await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1/dist/transformers.min.js');
        const pipe = await mod.pipeline(
          'automatic-speech-recognition',
          LOCAL_WHISPER_MODEL,
          {
            device: 'wasm',
            dtype: 'q8',
            progress_callback: (info) => {
              if (!info) return;
              if (info.status === 'progress' && typeof info.progress === 'number') {
                const pct = Math.round(info.progress);
                if (onProgress) onProgress(pct, `تحميل النموذج ${pct}%`);
                setMemStatus(`تحميل Whisper Quran (أول مرة فقط): ${pct}%`, true);
              }
            }
          }
        );
        localWhisperPipe = pipe;
        localWhisperLoading = false;
        setMemStatus('نموذج Whisper Quran جاهز — ابدأ التلاوة!', true);
        return pipe;
      } catch (err) {
        localWhisperLoading = false;
        localWhisperPromise = null;
        console.warn('Local Whisper load failed:', err);
        toast('تعذّر تحميل Whisper محليًا — سيتم استخدام الوضع الفوري');
        return null;
      }
    })();
    return localWhisperPromise;
  }

  async function decodeBlobTo16kFloat32(blob) {
    if (!lwAudioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      lwAudioCtx = new AC();
    }
    const ab = await blob.arrayBuffer();
    const audioBuf = await lwAudioCtx.decodeAudioData(ab);
    const targetRate = 16000;
    const ch0 = audioBuf.getChannelData(0);
    if (audioBuf.sampleRate === targetRate) return ch0;
    const ratio = audioBuf.sampleRate / targetRate;
    const newLen = Math.round(ch0.length / ratio);
    const out = new Float32Array(newLen);
    for (let i = 0; i < newLen; i++) {
      out[i] = ch0[Math.min(Math.floor(i * ratio), ch0.length - 1)];
    }
    return out;
  }

  async function startLocalWhisperListening() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      toast('المتصفح لا يدعم الميكروفون — سيتم استخدام الوضع الفوري');
      return false;
    }
    const pipe = await ensureLocalWhisper();
    if (!pipe) return false;
    try {
      lwStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      lwRec = new MediaRecorder(lwStream);
      lwRec.ondataavailable = async (ev) => {
        if (!ev.data || ev.data.size < 800 || !isListening || lwBusy) return;
        lwBusy = true;
        try {
          const samples = await decodeBlobTo16kFloat32(ev.data);
          const out = await pipe(samples, { language: 'arabic', task: 'transcribe' });
          const txt = (out && out.text ? out.text : '').trim();
          if (txt) processSpoken(txt, Date.now(), true);
        } catch (err) {
          console.warn('Local Whisper chunk error:', err);
        } finally {
          lwBusy = false;
        }
      };
      lwRec.start(3000);
      isListening = true;
      activeEngineLabel = 'Whisper Quran محلي';
      syncMicUI();
      setMemStatus('Whisper Quran يستمع إليك محليًا… ابدأ التلاوة', true);
      return true;
    } catch {
      toast('تعذّر تشغيل الميكروفون — تأكد من منح الإذن');
      return false;
    }
  }

  function stopLocalWhisperListening() {
    if (lwRec && lwRec.state !== 'inactive') {
      try { lwRec.stop(); } catch {}
    }
    lwRec = null;
    if (lwStream) {
      try { lwStream.getTracks().forEach((t) => t.stop()); } catch {}
      lwStream = null;
    }
    lwBusy = false;
  }

  async function startListening() {
    ensureQuranIndex();
    if (!pageLoaded) isDetected = false;
    const useApi = (engineMode === 'api' && whisperApiUrl) || (engineMode === 'auto' && whisperApiUrl);
    if (useApi) {
      const ok = await startApiListening();
      if (ok) return;
    }
    if (engineMode === 'local_whisper' || (engineMode === 'auto' && localWhisperPipe)) {
      const ok = await startLocalWhisperListening();
      if (ok) return;
    }
    activeEngineLabel = 'فوري محلي';
    startBrowserListening();
  }

  function startBrowserListening() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) { toast('متصفحك لا يدعم التعرّف الصوتي — استخدم Chrome أو اختر السورة يدويًا'); return; }
    ensureQuranIndex();
    if (!pageLoaded) isDetected = false;
    lastResultIdx = -1; consumedInResult = 0;
    recognition = new SpeechRec();
    recognition.lang = 'ar-SA';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (ev) => {
      const idx = ev.results.length - 1;
      const resItem = ev.results[idx];
      const t = resItem && resItem[0] ? resItem[0].transcript.trim() : '';
      const isFinal = !!(resItem && resItem.isFinal);
      if (t) processSpoken(t, idx, isFinal);
    };
    recognition.onerror = () => { stopListening(); toast('تأكد من السماح للميكروفون بالعمل'); };
    recognition.onend = () => { if (isListening) { lastResultIdx = -1; consumedInResult = 0; try { recognition.start(); } catch { stopListening(); } } };
    try {
      recognition.start();
      isListening = true;
      syncMicUI();
      setMemStatus(pageLoaded ? 'أستمع إليك الآن... واصل التسميع' : 'أستمع إليك الآن... اقرأ جزءًا من أي آية', true);
    } catch { stopListening(); }
  }

  function stopListening() {
    isListening = false;
    stopApiListening();
    if (recognition) { try { recognition.stop(); } catch {} recognition = null; }
    syncMicUI();
  }

  // ==================== شاشة اختبار التجويد (4 خطوات) ====================
  function formatTime(s) {
    const m = String(Math.floor(s / 60)).padStart(2, '0');
    const sec = String(s % 60).padStart(2, '0');
    return `${m}:${sec}`;
  }

  function stopTjRecording(discard = false) {
    isTjRecording = false;
    if (tjTimerInterval) { clearInterval(tjTimerInterval); tjTimerInterval = null; }
    if (tjMediaRecorder && tjMediaRecorder.state !== 'inactive') {
      try {
        if (discard) tjMediaRecorder.onstop = null;
        tjMediaRecorder.stop();
        tjMediaRecorder.stream.getTracks().forEach((t) => t.stop());
      } catch {}
    }
    tjMediaRecorder = null;
  }

  function renderTajweed() {
    const stepBar = `
      <div class="tj-steps">
        ${['اختيار الاختبار', 'تسجيل التلاوة', 'تحليل الأحكام', 'عرض النتيجة'].map((label, i) => {
          const n = i + 1;
          const cls = tjStep === n ? 'is-active' : tjStep > n ? 'is-done' : '';
          return `<div class="tj-step ${cls}"><span class="tj-step-num">${toArabicDigits(n)}</span><span>${label}</span></div>`;
        }).join('')}
      </div>
    `;

    let body = '';

    if (tjStep === 1) {
      body = `
        <section class="tr-card">
          <h3 class="tr-card-title">١. اختر نوع اختبار التجويد</h3>
          <div class="tj-tests-grid">
            ${TAJWEED_TESTS.map((t) => `
              <button type="button" class="tj-test-card ${t.featured ? 'is-featured' : ''}" data-tjpick="${t.id}">
                <strong>${t.featured ? '🌟 ' : ''}${t.title}</strong>
                <span>${t.desc}</span>
              </button>
            `).join('')}
          </div>
        </section>
      `;
    } else if (tjStep === 2) {
      body = `
        <section class="tr-card">
          <h3 class="tr-card-title">
            <span>٢. تسجيل التلاوة — ${selectedTjTest.title}</span>
            <button type="button" class="tr-btn" id="tjChangeTest">تغيير الحكم</button>
          </h3>
          <p style="margin:0;font-size:0.85rem;color:var(--text-muted);">${selectedTjTest.desc}</p>

          <div class="tj-verse-box">
            <div class="tj-verse-ref">${selectedTjTest.ref}</div>
            <div class="tj-verse-text">${selectedTjTest.text}</div>
          </div>

          <div class="tj-rec-controls">
            <button type="button" class="tr-btn" id="tjListenModel">🔊 استمع للنموذج الصحيح (العفاسي)</button>
            <div class="tj-timer" id="tjTimer">${formatTime(tjSeconds)}</div>
            <button type="button" class="tr-mic-btn ${isTjRecording ? 'is-listening' : ''}" id="tjRecBtn">
              <span class="tr-mic-dot"></span>
              <span>${isTjRecording ? 'إيقاف وتحليل التلاوة' : 'ابدأ تسجيل التلاوة'}</span>
            </button>
            <button type="button" class="tr-btn" id="tjDemoResultBtn">👁️ عرض مثال تجريبي للنتيجة</button>
          </div>
        </section>
      `;
    } else if (tjStep === 3) {
      body = `
        <section class="tr-card tj-analyzing">
          <div class="tj-spinner"></div>
          <h3 style="margin:0;color:var(--accent);">جارٍ تحليل مواضع أحكام التجويد...</h3>
          <p style="margin:0;font-size:0.86rem;color:var(--text-muted);">
            فحص مواضع المدود، والغنة، والإخفاء، والإدغام، والإظهار، والقلقلة
          </p>
        </section>
      `;
    } else if (tjStep === 4) {
      body = `
        <section class="tr-card">
          <div class="tj-result-hero">
            <div style="font-size:0.9rem;font-weight:800;color:var(--text-main);">نتيجة اختبار التجويد — ${selectedTjTest.title}</div>
            <div class="tj-score-num">${selectedTjTest.score}%</div>
            <span class="tj-demo-badge">نتيجة تجريبية</span>
            <p class="tj-demo-note">
              مثال توضيحي لشكل النتيجة وليس تقييمًا صوتيًا حقيقيًا. التقييم الدقيق لمخارج الحروف ومقادير المدود والغنة يحتاج محرك ذكاء اصطناعي صوتي متخصص على خادم خلفي.
            </p>
          </div>

          <div class="tj-rules-result-grid">
            ${selectedTjTest.rules.map((r) => `
              <div class="tj-rule-res-card">
                <div>
                  <strong>${r.name}</strong>
                  <small>${r.hint}</small>
                </div>
                <span class="tj-rating-pill ${r.cls}">${r.rating}</span>
              </div>
            `).join('')}
          </div>

          <div class="tj-audio-compare">
            ${tjRecordedUrl ? `<audio controls src="${tjRecordedUrl}" style="height:36px;max-width:100%;"></audio>` : ''}
            <button type="button" class="tr-btn" id="tjListenModel">🔊 استمع للنموذج الصحيح</button>
          </div>

          <div class="tj-actions-row">
            <button type="button" class="tr-btn tr-btn-accent" id="tjRetryBtn">↺ إعادة الاختبار</button>
            <button type="button" class="tr-btn" id="tjOtherRuleBtn">اختيار حكم آخر</button>
            <button type="button" class="tr-btn" id="tjGoMemBtn">🧠 اختبار الحفظ</button>
          </div>
        </section>
      `;
    }

    container.innerHTML = `
      <div class="tr-wrap">
        <header class="tr-header">
          <div>
            <h2>🎵 اختبار التجويد</h2>
            <p>اختر الحكم، سجّل تلاوتك، وشاهد نتيجة التقييم ومواضع التحسين</p>
          </div>
          <div class="tr-header-actions">
            <button type="button" class="tr-btn" id="trBackChoose">← تغيير الاختبار</button>
          </div>
        </header>
        ${stepBar}
        ${body}
      </div>
    `;

    document.getElementById('trBackChoose').onclick = () => { stopTjRecording(true); screen = 'choose'; render(); };

    container.querySelectorAll('[data-tjpick]').forEach((btn) => {
      btn.onclick = () => {
        selectedTjTest = TAJWEED_TESTS.find((x) => x.id === btn.dataset.tjpick) || TAJWEED_TESTS[0];
        tjSeconds = 0;
        if (tjRecordedUrl) { URL.revokeObjectURL(tjRecordedUrl); tjRecordedUrl = ''; }
        tjStep = 2;
        renderTajweed();
      };
    });

    const chBtn = document.getElementById('tjChangeTest');
    if (chBtn) chBtn.onclick = () => { stopTjRecording(true); tjStep = 1; renderTajweed(); };

    const modelBtn = document.getElementById('tjListenModel');
    if (modelBtn) {
      modelBtn.onclick = () => {
        if (previewAudio) previewAudio.pause();
        previewAudio = new Audio(selectedTjTest.audioUrl);
        previewAudio.play().catch(() => toast('تعذّر تشغيل النموذج الصوتي'));
      };
    }

    const demoBtn = document.getElementById('tjDemoResultBtn');
    if (demoBtn) demoBtn.onclick = goAnalyze;

    const recBtn = document.getElementById('tjRecBtn');
    if (recBtn) {
      recBtn.onclick = async () => {
        if (isTjRecording) {
          stopTjRecording(false);
          goAnalyze();
          return;
        }
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          tjAudioChunks = [];
          tjMediaRecorder = new MediaRecorder(stream);
          tjMediaRecorder.ondataavailable = (e) => { if (e.data && e.data.size > 0) tjAudioChunks.push(e.data); };
          tjMediaRecorder.onstop = () => {
            if (tjAudioChunks.length) {
              const blob = new Blob(tjAudioChunks, { type: 'audio/webm' });
              if (tjRecordedUrl) URL.revokeObjectURL(tjRecordedUrl);
              tjRecordedUrl = URL.createObjectURL(blob);
            }
          };
          tjMediaRecorder.start();
          isTjRecording = true;
          tjSeconds = 0;
          tjTimerInterval = setInterval(() => {
            tjSeconds += 1;
            const te = document.getElementById('tjTimer');
            if (te) te.textContent = formatTime(tjSeconds);
          }, 1000);
          renderTajweed();
        } catch {
          toast('يرجى السماح للميكروفون، أو استخدم زر «عرض مثال تجريبي للنتيجة»');
        }
      };
    }

    const retryBtn = document.getElementById('tjRetryBtn');
    if (retryBtn) retryBtn.onclick = () => { tjSeconds = 0; tjStep = 2; renderTajweed(); };
    const otherBtn = document.getElementById('tjOtherRuleBtn');
    if (otherBtn) otherBtn.onclick = () => { tjStep = 1; renderTajweed(); };
    const goMem = document.getElementById('tjGoMemBtn');
    if (goMem) goMem.onclick = () => { screen = 'memorize'; renderMemorize(); };
  }

  function goAnalyze() {
    tjStep = 3;
    renderTajweed();
    setTimeout(() => {
      tjStep = 4;
      renderTajweed();
    }, 1050);
  }

  // التهيئة الأولية
  render();

  window.KonTarteelModule = {
    onHide: () => stopAllAudioAndRec()
  };
})();