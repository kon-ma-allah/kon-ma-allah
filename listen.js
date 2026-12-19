/* قسم الاستماع للقرآن الكريم الاحترافي — ملف مستقل (listen.js) */
(function () {
  const container = document.getElementById('view-listen');
  if (!container) return;

  const SURAHS_CACHE_KEY = 'kon_quran_surahs_v1';
  const MP3QURAN_CACHE_KEY = 'kon_mp3quran_reciters_v5';
  const RESUME_KEY = 'kon_listen_resume_v1';
  const FAV_KEY = 'kon_listen_favorites_v1';
  const PLAYLISTS_KEY = 'kon_listen_playlists_v1';
  const LISTEN_STATS_KEY = 'kon_listen_stats_v1';

  const SAUDI_KEYWORDS = [
    'السديس', 'الشريم', 'المعيقلي', 'الدوسري', 'القطامي', 'بليلة', 'الجليل', 'الجهني',
    'الغامدي', 'العجمي', 'الحذيفي', 'جابر', 'أيوب', 'المحيسني', 'اللحيدان', 'الكلباني',
    'البدير', 'القاسم', 'حنيف', 'المطرود', 'خياط', 'الأخضر', 'الأحمد', 'الزامل', 'ريان',
    'المغامسي', 'الشهري', 'الزهراني', 'المالكي', 'القحطاني', 'الغزاوي', 'الثبيتي', 'الحربي'
  ];

  const FAMOUS_KEYWORDS = [
    'العفاسي', 'الحصري', 'المنشاوي', 'عبد الباسط', 'السديس', 'المعيقلي', 'الشريم',
    'الغامدي', 'الدوسري', 'القطامي', 'العجمي', 'الحذيفي', 'الشاطري', 'جبريل', 'أيوب'
  ];

  function isSaudiReciterName(name) {
    return SAUDI_KEYWORDS.some((kw) => (name || '').includes(kw));
  }

  function isFamousReciterName(name) {
    return FAMOUS_KEYWORDS.some((kw) => (name || '').includes(kw));
  }

  const FALLBACK_RECITERS = [
    { id: 'https://server11.mp3quran.net/sds/', name: '🕌 عبد الرحمن السديس — إمام الحرم المكي', server: 'https://server11.mp3quran.net/sds/', isSaudi: true, isFamous: true },
    { id: 'https://server7.mp3quran.net/shur/', name: '🕌 سعود الشريم — إمام الحرم المكي', server: 'https://server7.mp3quran.net/shur/', isSaudi: true, isFamous: true },
    { id: 'https://server12.mp3quran.net/maher/', name: '🕌 ماهر المعيقلي — إمام الحرم المكي', server: 'https://server12.mp3quran.net/maher/', isSaudi: true, isFamous: true },
    { id: 'https://server11.mp3quran.net/yasser/', name: '🕌 ياسر الدوسري — إمام الحرم المكي', server: 'https://server11.mp3quran.net/yasser/', isSaudi: true, isFamous: true },
    { id: 'https://server6.mp3quran.net/qtm/', name: '🕌 ناصر القطامي — الرياض', server: 'https://server6.mp3quran.net/qtm/', isSaudi: true, isFamous: true },
    { id: 'https://server10.mp3quran.net/jleel/', name: '🕌 خالد الجليل — الرياض', server: 'https://server10.mp3quran.net/jleel/', isSaudi: true },
    { id: 'https://server6.mp3quran.net/balilah/', name: '🕌 بندر بليلة — إمام الحرم المكي', server: 'https://server6.mp3quran.net/balilah/', isSaudi: true },
    { id: 'https://server13.mp3quran.net/jhn/', name: '🕌 عبد الله عواد الجهني — إمام الحرم المكي', server: 'https://server13.mp3quran.net/jhn/', isSaudi: true },
    { id: 'https://server7.mp3quran.net/s_gmd/', name: '🕌 سعد الغامدي — الدمام', server: 'https://server7.mp3quran.net/s_gmd/', isSaudi: true, isFamous: true },
    { id: 'https://server10.mp3quran.net/ajm/', name: '🕌 أحمد بن علي العجمي — الخبر', server: 'https://server10.mp3quran.net/ajm/', isSaudi: true, isFamous: true },
    { id: 'https://server9.mp3quran.net/hthfi/', name: '🕌 علي الحذيفي — إمام الحرم النبوي', server: 'https://server9.mp3quran.net/hthfi/', isSaudi: true, isFamous: true },
    { id: 'https://server11.mp3quran.net/a_jbr/', name: '🕌 علي جابر — إمام الحرم المكي رحمه الله', server: 'https://server11.mp3quran.net/a_jbr/', isSaudi: true },
    { id: 'https://server8.mp3quran.net/ayyub/', name: '🕌 محمد أيوب — إمام الحرم النبوي رحمه الله', server: 'https://server8.mp3quran.net/ayyub/', isSaudi: true, isFamous: true },
    { id: 'https://server6.mp3quran.net/buayjan/', name: '🕌 عبد الله البعيجان — إمام الحرم النبوي', server: 'https://server6.mp3quran.net/buayjan/', isSaudi: true },
    { id: 'https://server6.mp3quran.net/budair/', name: '🕌 صلاح البدير — إمام الحرم النبوي', server: 'https://server6.mp3quran.net/budair/', isSaudi: true },
    { id: 'https://server8.mp3quran.net/qasm/', name: '🕌 عبد المحسن القاسم — إمام الحرم النبوي', server: 'https://server8.mp3quran.net/qasm/', isSaudi: true },
    { id: 'https://server8.mp3quran.net/lhdan/', name: '🕌 محمد اللحيدان — الرياض', server: 'https://server8.mp3quran.net/lhdan/', isSaudi: true },
    { id: 'https://server6.mp3quran.net/mhsny/', name: '🕌 محمد المحيسني — مكة المكرمة', server: 'https://server6.mp3quran.net/mhsny/', isSaudi: true },
    { id: 'https://server8.mp3quran.net/klbani/', name: '🕌 عادل الكلباني — الرياض', server: 'https://server8.mp3quran.net/klbani/', isSaudi: true },
    { id: 'https://server8.mp3quran.net/wdood/', name: '🕌 عبد الودود حنيف — المدينة المنورة', server: 'https://server8.mp3quran.net/wdood/', isSaudi: true },
    { id: 'https://server8.mp3quran.net/mtrod/', name: '🕌 عبد الله المطرود — الرياض', server: 'https://server8.mp3quran.net/mtrod/', isSaudi: true },
    { id: 'https://server6.mp3quran.net/akdr/', name: '🕌 إبراهيم الأخضر — المدينة المنورة', server: 'https://server6.mp3quran.net/akdr/', isSaudi: true },
    { id: 'https://server12.mp3quran.net/kyat/', name: '🕌 عبد الله خياط — إمام الحرم المكي رحمه الله', server: 'https://server12.mp3quran.net/kyat/', isSaudi: true },
    { id: 'https://server6.mp3quran.net/ryan/', name: '🕌 عادل ريان — جدة', server: 'https://server6.mp3quran.net/ryan/', isSaudi: true },
    { id: 'https://server8.mp3quran.net/a_ahmed/', name: '🕌 عبد العزيز الأحمد — القصيم', server: 'https://server8.mp3quran.net/a_ahmed/', isSaudi: true },
    { id: 'https://server8.mp3quran.net/afs/', name: 'مشاري راشد العفاسي — حفص عن عاصم', server: 'https://server8.mp3quran.net/afs/', isFamous: true },
    { id: 'https://server13.mp3quran.net/husr/', name: 'محمود خليل الحصري — حفص عن عاصم', server: 'https://server13.mp3quran.net/husr/', isFamous: true },
    { id: 'https://server10.mp3quran.net/minsh/', name: 'محمد صديق المنشاوي — حفص عن عاصم', server: 'https://server10.mp3quran.net/minsh/', isFamous: true },
    { id: 'https://server7.mp3quran.net/basit/', name: 'عبد الباسط عبد الصمد — حفص عن عاصم', server: 'https://server7.mp3quran.net/basit/', isFamous: true }
  ];

  let surahs = [];
  let reciters = [...FALLBACK_RECITERS];
  let filteredReciters = [...FALLBACK_RECITERS];
  let radios = [];
  let currentSurah = 1;
  let currentReciter = FALLBACK_RECITERS[0];
  let activeQuickFilter = 'all';
  let isLoopSurah = false;
  let autoNext = true;
  let sleepSecondsLeft = 0;
  let sleepOnSurahEnd = false;
  let sleepIntervalId = null;

  // حالة وضع استمع وتابع + التكرار للحفظ
  let followAyahs = [];
  let followActiveIdx = -1;
  let isAyahRepeatMode = false;
  let repeatFrom = 1;
  let repeatTo = 7;
  let repeatTargetCount = 3;
  let repeatDoneCount = 0;
  let ayahAutoAdvance = true;

  const mainAudio = new Audio();
  const ayahAudio = new Audio();

  function toast(msg) {
    if (window.KonApp && typeof window.KonApp.showToast === 'function') {
      window.KonApp.showToast(msg);
    }
  }

  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) return '00:00';
    const s = Math.floor(sec);
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const rem = s % 60;
    const mm = String(mins).padStart(2, '0');
    const ss = String(rem).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
  }

  function normalizeServer(url) {
    if (!url) return '';
    return url.endsWith('/') ? url : `${url}/`;
  }

  function getSurahAudioUrl(reciter, surahNum) {
    if (!reciter) return '';
    if (reciter.type === 'radio') return reciter.url;
    if (reciter.type === 'qiraat10') return `https://qiraat10.com/api/v1/reciters/${reciter.qiraatId}/chapters/${Number(surahNum)}`;
    if (reciter.type === 'islamic') return `https://cdn.islamic.network/quran/audio-surah/128/${reciter.identifier}/${Number(surahNum)}.mp3`;
    if (reciter.type === 'template') {
      const sPad = String(surahNum).padStart(3, '0');
      return reciter.template.replace(/\{surah:03d\}/g, sPad).replace(/\{surah\}/g, String(Number(surahNum))).replace(/\{ayah:03d\}/g, '001').replace(/\{ayah\}/g, '1');
    }
    const padded = String(surahNum).padStart(3, '0');
    return `${normalizeServer(reciter.server)}${padded}.mp3`;
  }

  function getCurrentSurahName(num = currentSurah) {
    const found = surahs.find((s) => Number(s.number) === Number(num));
    return found ? found.name : `سورة رقم ${num}`;
  }

  // بناء هيكل الواجهة بالكامل حسب الترتيب المقترح
  container.innerHTML = `
    <div class="listen-hero">
      <div>
        <span class="listen-hero-kicker">✨ السلام الداخلي يبدأ بآية</span>
        <h2>استمع للقرآن</h2>
        <p>اختر قارئك المفضل واستمتع بتلاوة القرآن الكريم مع المتابعة والتكرار والإذاعات المباشرة</p>
        <span id="listenCountBadge" class="listen-count-badge">🎙️ جاري تحميل مكتبة القراء...</span>
      </div>
      <button type="button" class="back-home-btn" id="listenBackHomeBtn">🏠 العودة للرئيسية</button>
    </div>

    <!-- تابع استماعك -->
    <div id="listenResumeCard" class="listen-resume-card" hidden>
      <div class="listen-resume-info">
        <span class="listen-resume-tag">🎧 تابع استماعك</span>
        <h3 id="resumeSurahTitle" class="listen-resume-title">سورة البقرة</h3>
        <p id="resumeReciterSub" class="listen-resume-sub">آخر موضع استماع • 0% مكتمل</p>
        <div class="listen-resume-track"><div id="resumeProgressFill" class="listen-resume-fill" style="width:0%"></div></div>
      </div>
      <button type="button" id="resumePlayBtn" class="pro-btn pro-btn-main">▶️ استكمل الاستماع</button>
    </div>

    <!-- 4 بطاقات الوصول السريع -->
    <div class="listen-quick-grid">
      <button type="button" class="listen-quick-tile active" data-lpanel="reciters">
        <span class="listen-quick-icon">🎙️</span>
        <span class="listen-quick-title">القراء</span>
        <span class="listen-quick-sub">اكتشف القراء والروايات</span>
      </button>
      <button type="button" class="listen-quick-tile" data-lpanel="radios">
        <span class="listen-quick-icon">📻</span>
        <span class="listen-quick-title">الإذاعات</span>
        <span class="listen-quick-sub">بث مباشر 24 ساعة</span>
      </button>
      <button type="button" class="listen-quick-tile" data-lpanel="repeat">
        <span class="listen-quick-icon">🔁</span>
        <span class="listen-quick-title">تكرار الآيات</span>
        <span class="listen-quick-sub">للحفظ والمراجعة</span>
      </button>
      <button type="button" class="listen-quick-tile" data-lpanel="library">
        <span class="listen-quick-icon">❤️</span>
        <span class="listen-quick-title">المفضلة وقوائمك</span>
        <span class="listen-quick-sub">قوائم تشغيل خاصة</span>
      </button>
      <button type="button" class="listen-quick-tile" data-lpanel="compare">
        <span class="listen-quick-icon">⚖️</span>
        <span class="listen-quick-title">مقارنة القراء</span>
        <span class="listen-quick-sub">نفس السورة بأصوات متعددة</span>
      </button>
      <button type="button" class="listen-quick-tile" data-lpanel="voice">
        <span class="listen-quick-icon">🎤</span>
        <span class="listen-quick-title">البحث الصوتي</span>
        <span class="listen-quick-sub">اطلب سورة أو قارئاً بصوتك</span>
      </button>
      <button type="button" class="listen-quick-tile" data-lpanel="jam">
        <span class="listen-quick-icon">👥</span>
        <span class="listen-quick-title">الاستماع الجماعي</span>
        <span class="listen-quick-sub">جلسة استماع متزامنة برابط</span>
      </button>
    </div>

    <!-- اللوحات التفاعلية لكل تبويب -->
    <section class="listen-subpanel" id="lpanel-reciters">
      <div class="listen-filter-pills" id="listenFilterPills">
        <button type="button" class="listen-filter-pill active" data-lfilter="all">🌍 جميع القراء</button>
        <button type="button" class="listen-filter-pill" data-lfilter="famous">⭐ أشهر القراء</button>
        <button type="button" class="listen-filter-pill" data-lfilter="saudi">🕌 القراء السعوديون</button>
        <button type="button" class="listen-filter-pill" data-lfilter="riwayat">📜 الروايات المختلفة</button>
      </div>
      <div class="listen-controls-grid">
        <div class="listen-field">
          <label for="listenSurahSelect">السورة (114 سورة)</label>
          <select id="listenSurahSelect" class="listen-select"></select>
        </div>
        <div class="listen-field">
          <label for="listenReciterSearch">بحث باسم القارئ أو الرواية</label>
          <input id="listenReciterSearch" type="text" placeholder="مثال: المعيقلي، ورش، قالون..." class="listen-input" />
        </div>
        <div class="listen-field">
          <label for="listenReciterSelect">القارئ المختار</label>
          <select id="listenReciterSelect" class="listen-select"></select>
        </div>
      </div>
    </section>

    <section class="listen-subpanel" id="lpanel-radios" hidden>
      <h3 style="margin-top:0;">📻 إذاعات القرآن المباشرة</h3>
      <div class="listen-filter-pills" id="radioFilterPills">
        <button type="button" class="listen-filter-pill active" data-rfilter="all">🌐 كل الإذاعات</button>
        <button type="button" class="listen-filter-pill" data-rfilter="haramain">🕋 الحرمين والسعودية</button>
        <button type="button" class="listen-filter-pill" data-rfilter="diverse">✨ إذاعات متنوعة</button>
      </div>
      <div id="radioGrid" class="radio-grid">جاري تحميل الإذاعات...</div>
    </section>

    <section class="listen-subpanel" id="lpanel-repeat" hidden>
      <h3 style="margin-top:0;">🔁 الاستماع للآيات بالتكرار (للحفظ والمراجعة)</h3>
      <div class="listen-controls-grid">
        <div class="listen-field">
          <label for="repFromInput">من آية</label>
          <input id="repFromInput" type="number" min="1" value="1" class="listen-input" />
        </div>
        <div class="listen-field">
          <label for="repToInput">إلى آية</label>
          <input id="repToInput" type="number" min="1" value="7" class="listen-input" />
        </div>
        <div class="listen-field">
          <label for="repCountSelect">عدد مرات التكرار لكل آية</label>
          <select id="repCountSelect" class="listen-select">
            <option value="1">مرة واحدة</option>
            <option value="3" selected>3 مرات</option>
            <option value="5">5 مرات</option>
            <option value="7">7 مرات</option>
            <option value="10">10 مرات</option>
            <option value="999">تكرار مستمر</option>
          </select>
        </div>
        <div class="listen-field">
          <label>تشغيل الحفظ</label>
          <button type="button" id="startRepeatModeBtn" class="pro-btn pro-btn-main">▶️ بدء التكرار والحفظ</button>
        </div>
      </div>
      <p id="repeatStatusText" style="color:var(--text-muted); font-size:0.86rem; margin:0.75rem 0 0;">اختر نطاق الآيات واضغط بدء التكرار لتلاوة الآيات آية بآية مع التظليل الأزرق.</p>
    </section>

    <section class="listen-subpanel" id="lpanel-library" hidden>
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem; margin-bottom:0.8rem;">
        <h3 style="margin:0;">❤️ المفضلة وقوائم التشغيل الخاصة</h3>
        <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
          <input id="newPlaylistInput" type="text" placeholder="اسم قائمة جديدة..." class="listen-input" style="width:190px;" />
          <button type="button" id="createPlaylistBtn" class="pro-btn pro-btn-main">+ إنشاء قائمة</button>
        </div>
      </div>
      <div id="favoritesBox" style="margin-bottom:0.9rem;"></div>
      <div id="playlistsBox"></div>
    </section>

    <section class="listen-subpanel" id="lpanel-compare" hidden>
      <h3 style="margin-top:0;">⚖️ مقارنة أصوات القراء لنفس السورة</h3>
      <p style="font-size:0.84rem; color:var(--text-muted); margin-top:0;">اختر قارئين أو أكثر وانتقل بين تلاوتهم للسورة الحالية بسهولة.</p>
      <div class="listen-compare-row">
        <select id="cmpReciterA" class="listen-select"></select>
        <select id="cmpReciterB" class="listen-select"></select>
      </div>
      <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
        <button type="button" id="cmpPlayA" class="pro-btn pro-btn-main">▶️ استمع للقارئ الأول</button>
        <button type="button" id="cmpPlayB" class="pro-btn">▶️ استمع للقارئ الثاني</button>
      </div>
    </section>

    <section class="listen-subpanel" id="lpanel-voice" hidden>
      <h3 style="margin-top:0;">🎤 البحث الصوتي الذكي</h3>
      <p style="font-size:0.84rem; color:var(--text-muted); margin-top:0;">اضغط على الميكروفون وقل مثل: «سورة الكهف» أو «البقرة» أو «المعيقلي».</p>
      <button type="button" id="listenVoiceMicBtn" class="pro-btn pro-btn-main">🎤 تحدث الآن</button>
      <div id="listenVoiceTranscript" style="margin-top:0.65rem; font-size:0.88rem; color:var(--accent);"></div>
    </section>

    <section class="listen-subpanel" id="lpanel-jam" hidden>
      <h3 style="margin-top:0;">👥 الاستماع الجماعي المتزامن</h3>
      <p style="font-size:0.84rem; color:var(--text-muted); margin-top:0;">أنشئ جلسة استماع للتلاوة الحالية وشارك رمز الجلسة ورابطها مع العائلة أو الأصدقاء.</p>
      <div style="display:flex; gap:0.5rem; flex-wrap:wrap; align-items:center;">
        <input type="text" id="jamHostName" class="listen-input" placeholder="اسمك (صاحب الجلسة)" style="max-width:210px;" />
        <button type="button" id="jamCreateBtn" class="pro-btn pro-btn-main">إنشاء جلسة ومشاركة الرابط</button>
      </div>
      <div id="jamStatusBox" class="listen-feature-box" hidden></div>
    </section>

    <!-- المشغل الاحترافي -->
    <section class="pro-player-card" id="proPlayerCard">
      <div class="pro-player-top">
        <div class="pro-artwork" id="proArtwork">🎧</div>
        <div class="pro-track-meta">
          <h3 id="proTrackSurah" class="pro-track-surah">سورة الفاتحة</h3>
          <p id="proTrackReciter" class="pro-track-reciter">عبد الرحمن السديس — إمام الحرم المكي</p>
          <div class="pro-track-badges">
            <span class="pro-mini-badge" id="proCurrentAyahBadge">تلاوة متكاملة</span>

          </div>
        </div>
      </div>

      <div class="pro-progress-wrap">
        <input type="range" id="proSeekSlider" class="pro-range" min="0" max="100" value="0" />
        <div class="pro-time-row">
          <span id="proCurrentTime">00:00</span>
          <span id="proDurationTime">00:00</span>
        </div>
      </div>

      <div class="pro-controls-row">
        <button type="button" id="proPrevSurahBtn" class="pro-btn" title="السورة السابقة">⏮️</button>
        <button type="button" id="proBack10Btn" class="pro-btn">-10 ث</button>
        <button type="button" id="proPlayPauseBtn" class="pro-btn pro-btn-main">▶️ تشغيل</button>
        <button type="button" id="proFwd10Btn" class="pro-btn">+10 ث</button>
        <button type="button" id="proNextSurahBtn" class="pro-btn" title="السورة التالية">⏭️</button>
        <button type="button" id="proSpeedBtn" class="pro-btn">⚡ 1x</button>
        <button type="button" id="proLoopBtn" class="pro-btn">🔁 تكرار</button>
      </div>

      <!-- مؤقت النوم التفاعلي -->
      <div class="sleep-pills-bar">
        <span style="font-size:0.84rem; color:var(--text-muted); font-weight:700;">🌙 مؤقت النوم:</span>
        <button type="button" class="pro-btn sleep-pill" data-mins="15">15 د</button>
        <button type="button" class="pro-btn sleep-pill" data-mins="30">30 د</button>
        <button type="button" class="pro-btn sleep-pill" data-mins="45">45 د</button>
        <button type="button" class="pro-btn sleep-pill" data-mins="60">ساعة</button>
        <button type="button" class="pro-btn sleep-pill" data-mins="end">عند انتهاء السورة</button>
        <button type="button" class="pro-btn sleep-pill" data-mins="0">إلغاء</button>
        <span id="sleepCountdownText" class="sleep-countdown-pill"></span>
      </div>
    </section>

    <!-- اقتراحات قرآنية ذكية -->
    <div style="margin-bottom:1.1rem;">
      <h3 style="margin:0 0 0.65rem; font-size:1.08rem;">✨ اقتراحات قرآنية ذكية</h3>
      <div class="smart-suggestions-row">
        <button type="button" class="smart-suggest-card" data-sug-surah="67" data-sug-q="الحصري">
          <strong>🌙 تلاوات هادئة قبل النوم</strong>
          <span>سورة الملك • بصوت هادئ مطمئن</span>
        </button>
        <button type="button" class="smart-suggest-card" data-sug-surah="112" data-sug-q="العفاسي">
          <strong>⚡ سور قصيرة (جزء عمّ)</strong>
          <span>سورة الإخلاص والمعوذات</span>
        </button>
        <button type="button" class="smart-suggest-card" data-sug-surah="19" data-sug-q="الدوسري">
          <strong>💛 تلاوات خاشعة</strong>
          <span>سورة مريم • الشيخ ياسر الدوسري</span>
        </button>
        <button type="button" class="smart-suggest-card" data-sug-surah="78" data-sug-q="المنشاوي">
          <strong>🧠 تلاوات تساعد على الحفظ</strong>
          <span>سورة النبأ • الشيخ المنشاوي</span>
        </button>
      </div>
    </div>

    <!-- زر واحد لفتح وإغلاق قسم استمع وتابع الآيات بالكامل -->
    <div style="margin-bottom:1rem; text-align:center;">
      <button type="button" id="toggleFollowSectionBtn" class="pro-btn" style="padding:0.7rem 1.4rem; font-size:0.95rem;">🔵 فتح قسم استمع وتابع الآيات</button>
    </div>

    <section class="listen-subpanel" id="followWholePanel" hidden>
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem;">
        <h3 style="margin:0;">🔵 استمع وتابع الآيات</h3>
        <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
          <button type="button" id="followPlayAyahsBtn" class="pro-btn pro-btn-main">▶️ تلاوة وتظليل الآيات</button>
          <button type="button" id="openInMushafBtn" class="pro-btn">📖 افتح في المصحف</button>
        </div>
      </div>
      <div id="followVersesBox" class="follow-verses-box">جاري تحميل آيات السورة...</div>
    </section>
  `;

  // إضافة المشغل المصغر الثابت أسفل التطبيق بالكامل
  let miniPlayer = document.getElementById('konGlobalMiniPlayer');
  if (!miniPlayer) {
    miniPlayer = document.createElement('div');
    miniPlayer.id = 'konGlobalMiniPlayer';
    miniPlayer.className = 'kon-mini-player';
    miniPlayer.hidden = true;
    miniPlayer.innerHTML = `
      <div class="kon-mini-meta">
        <div class="kon-mini-title" id="miniTitle">سورة الفاتحة</div>
        <div class="kon-mini-sub" id="miniSub">القارئ</div>
      </div>
      <div class="kon-mini-actions">
        <button type="button" class="pro-btn" id="miniBack10Btn">-10ث</button>
        <button type="button" class="pro-btn pro-btn-main" id="miniPlayBtn">⏸️</button>
        <button type="button" class="pro-btn" id="miniFwd10Btn">+10ث</button>
        <button type="button" class="pro-btn" id="miniOpenListenBtn">🎧</button>
        <button type="button" class="pro-btn" id="miniCloseBtn">✕</button>
      </div>
    `;
    document.body.appendChild(miniPlayer);
  }

  function updateMiniPlayerVisibility() {
    const isListenActive = !container.hidden;
    const hasAudio = !mainAudio.paused || !ayahAudio.paused || Boolean(mainAudio.src && mainAudio.currentTime > 0);
    miniPlayer.hidden = isListenActive || !hasAudio;
    document.getElementById('miniTitle').textContent = getCurrentSurahName();
    document.getElementById('miniSub').textContent = currentReciter ? currentReciter.name : '';
    document.getElementById('miniPlayBtn').textContent = mainAudio.paused && ayahAudio.paused ? '▶️' : '⏸️';
  }

  // مراقبة التنقل بين الأقسام لإظهار المشغل المصغر تلقائياً
  const viewObs = new MutationObserver(updateMiniPlayerVisibility);
  viewObs.observe(container, { attributes: true, attributeFilter: ['hidden'] });

  document.getElementById('miniPlayBtn').addEventListener('click', toggleMainPlay);
  document.getElementById('miniBack10Btn').addEventListener('click', () => { mainAudio.currentTime = Math.max(0, mainAudio.currentTime - 10); });
  document.getElementById('miniFwd10Btn').addEventListener('click', () => { mainAudio.currentTime = Math.min(mainAudio.duration || 99999, mainAudio.currentTime + 10); });
  document.getElementById('miniOpenListenBtn').addEventListener('click', () => {
    if (window.KonApp && window.KonApp.switchView) window.KonApp.switchView('listen');
  });
  document.getElementById('miniCloseBtn').addEventListener('click', () => {
    mainAudio.pause();
    ayahAudio.pause();
    miniPlayer.hidden = true;
  });

  // التنقل بين اللوحات الأربع
  container.querySelectorAll('.listen-quick-tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      container.querySelectorAll('.listen-quick-tile').forEach((t) => t.classList.remove('active'));
      tile.classList.add('active');
      const target = tile.dataset.lpanel;
      container.querySelectorAll('.listen-subpanel[id^="lpanel-"]').forEach((p) => {
        p.hidden = p.id !== `lpanel-${target}`;
      });
    });
  });

  document.getElementById('listenBackHomeBtn').addEventListener('click', () => {
    if (window.KonApp && window.KonApp.switchView) window.KonApp.switchView('home');
  });

  // استكمال الاستماع (Resume)
  function saveResumeState() {
    if (!currentReciter || currentReciter.type === 'radio') return;
    const pct = mainAudio.duration ? Math.round((mainAudio.currentTime / mainAudio.duration) * 100) : 0;
    const data = {
      surah: currentSurah,
      surahName: getCurrentSurahName(),
      reciterId: currentReciter.id,
      reciterName: currentReciter.name,
      time: mainAudio.currentTime || 0,
      pct
    };
    localStorage.setItem(RESUME_KEY, JSON.stringify(data));
    renderResumeCard();
  }

  function renderResumeCard() {
    try {
      const data = JSON.parse(localStorage.getItem(RESUME_KEY) || 'null');
      const card = document.getElementById('listenResumeCard');
      if (data && data.surah) {
        card.hidden = false;
        document.getElementById('resumeSurahTitle').textContent = data.surahName || getCurrentSurahName(data.surah);
        document.getElementById('resumeReciterSub').textContent = `${data.reciterName} • ${data.pct || 0}% مكتمل`;
        document.getElementById('resumeProgressFill').style.width = `${data.pct || 0}%`;
      }
    } catch {}
  }

  document.getElementById('resumePlayBtn').addEventListener('click', () => {
    try {
      const data = JSON.parse(localStorage.getItem(RESUME_KEY) || 'null');
      if (!data) return;
      currentSurah = data.surah;
      const found = reciters.find((r) => r.id === data.reciterId);
      if (found) currentReciter = found;
      loadTrack(true, data.time || 0);
    } catch {}
  });

  // تحميل السورة في المشغل الاحترافي
  function loadTrack(autoPlay = false, seekTo = 0) {
    ayahAudio.pause();
    isAyahRepeatMode = false;
    const url = getSurahAudioUrl(currentReciter, currentSurah);
    const sName = getCurrentSurahName();

    document.getElementById('proTrackSurah').textContent = currentReciter.type === 'radio' ? currentReciter.name : sName;
    document.getElementById('proTrackReciter').textContent = currentReciter.type === 'radio' ? 'بث إذاعي مباشر 24 ساعة' : currentReciter.name;
    document.getElementById('proCurrentAyahBadge').textContent = currentReciter.type === 'radio' ? '● بث مباشر' : `سورة ${currentSurah} من 114`;
    document.getElementById('listenSurahSelect').value = String(currentSurah);
    updateFavButtonState();

    if (mainAudio.src !== url) {
      mainAudio.src = url;
    }

    if (seekTo > 0) {
      mainAudio.addEventListener('loadedmetadata', function onMeta() {
        mainAudio.currentTime = Math.min(seekTo, mainAudio.duration || seekTo);
        mainAudio.removeEventListener('loadedmetadata', onMeta);
      });
    }

    if (autoPlay) {
      mainAudio.play().catch(() => toast('اضغط زر التشغيل للبدء'));
    }

    loadFollowVerses(currentSurah);
    updateMiniPlayerVisibility();
  }

  function toggleMainPlay() {
    if (!mainAudio.src) {
      loadTrack(true);
    } else if (mainAudio.paused) {
      ayahAudio.pause();
      mainAudio.play().catch(() => {});
    } else {
      mainAudio.pause();
    }
  }

  mainAudio.addEventListener('play', () => {
    document.getElementById('proPlayPauseBtn').textContent = '⏸️ إيقاف مؤقت';
    updateMiniPlayerVisibility();
  });

  mainAudio.addEventListener('pause', () => {
    document.getElementById('proPlayPauseBtn').textContent = '▶️ تشغيل';
    saveResumeState();
    updateMiniPlayerVisibility();
  });

  mainAudio.addEventListener('timeupdate', () => {
    const cur = mainAudio.currentTime || 0;
    const dur = mainAudio.duration || 0;
    document.getElementById('proCurrentTime').textContent = formatTime(cur);
    document.getElementById('proDurationTime').textContent = formatTime(dur);
    if (dur > 0) {
      document.getElementById('proSeekSlider').value = String((cur / dur) * 100);
    }
    if (Math.floor(cur) % 5 === 0) saveResumeState();
  });

  mainAudio.addEventListener('ended', () => {
    if (sleepOnSurahEnd) {
      sleepOnSurahEnd = false;
      document.getElementById('sleepCountdownText').textContent = '';
      toast('تم إيقاف التلاوة عند انتهاء السورة 🌙');
      return;
    }
    if (isLoopSurah) {
      mainAudio.currentTime = 0;
      mainAudio.play().catch(() => {});
    } else if (autoNext && currentSurah < 114 && currentReciter.type !== 'radio') {
      currentSurah += 1;
      loadTrack(true);
    }
  });

  document.getElementById('proSeekSlider').addEventListener('input', (e) => {
    if (mainAudio.duration) {
      mainAudio.currentTime = (Number(e.target.value) / 100) * mainAudio.duration;
    }
  });

  document.getElementById('proPlayPauseBtn').addEventListener('click', toggleMainPlay);
  document.getElementById('proBack10Btn').addEventListener('click', () => { mainAudio.currentTime = Math.max(0, mainAudio.currentTime - 10); });
  document.getElementById('proFwd10Btn').addEventListener('click', () => { mainAudio.currentTime = Math.min(mainAudio.duration || 99999, mainAudio.currentTime + 10); });
  document.getElementById('proPrevSurahBtn').addEventListener('click', () => {
    currentSurah = currentSurah > 1 ? currentSurah - 1 : 114;
    loadTrack(true);
  });
  document.getElementById('proNextSurahBtn').addEventListener('click', () => {
    currentSurah = currentSurah < 114 ? currentSurah + 1 : 1;
    loadTrack(true);
  });

  const speeds = [1, 1.25, 1.5, 0.75];
  let speedIdx = 0;
  document.getElementById('proSpeedBtn').addEventListener('click', (e) => {
    speedIdx = (speedIdx + 1) % speeds.length;
    const sp = speeds[speedIdx];
    mainAudio.playbackRate = sp;
    ayahAudio.playbackRate = sp;
    e.currentTarget.textContent = `⚡ ${sp}x`;
  });

  document.getElementById('proLoopBtn').addEventListener('click', (e) => {
    isLoopSurah = !isLoopSurah;
    e.currentTarget.classList.toggle('active', isLoopSurah);
    e.currentTarget.textContent = isLoopSurah ? '🔁 تكرار: مفعّل' : '🔁 تكرار';
  });



  // مؤقت النوم التفاعلي مع عد تنازلي حي
  container.querySelectorAll('.sleep-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.sleep-pill').forEach((b) => b.classList.remove('active'));
      if (sleepIntervalId) clearInterval(sleepIntervalId);
      sleepOnSurahEnd = false;
      sleepSecondsLeft = 0;

      const val = btn.dataset.mins;
      if (val === '0') {
        document.getElementById('sleepCountdownText').textContent = '';
        toast('تم إلغاء مؤقت النوم');
        return;
      }

      btn.classList.add('active');
      if (val === 'end') {
        sleepOnSurahEnd = true;
        document.getElementById('sleepCountdownText').textContent = '🌙 سيتوقف عند انتهاء السورة';
        return;
      }

      sleepSecondsLeft = Number(val) * 60;
      const updateSleepUI = () => {
        document.getElementById('sleepCountdownText').textContent = `⏱️ متبقي: ${formatTime(sleepSecondsLeft)}`;
      };
      updateSleepUI();
      sleepIntervalId = setInterval(() => {
        sleepSecondsLeft -= 1;
        if (sleepSecondsLeft <= 0) {
          clearInterval(sleepIntervalId);
          mainAudio.pause();
          ayahAudio.pause();
          document.getElementById('sleepCountdownText').textContent = '';
          toast('انتهى مؤقت النوم — تصبح على خير 🌙');
        } else {
          updateSleepUI();
        }
      }, 1000);
    });
  });

  // المفضلة وقوائم التشغيل الخاصة
  function getFavorites() {
    try { return JSON.parse(localStorage.getItem(FAV_KEY) || '[]'); } catch { return []; }
  }

  function saveFavorites(list) {
    localStorage.setItem(FAV_KEY, JSON.stringify(list));
    renderLibrary();
    updateFavButtonState();
  }

  function updateFavButtonState() {
    const favs = getFavorites();
    const exists = favs.some((f) => f.surah === currentSurah && f.reciterId === currentReciter.id);
    const _fb = document.getElementById('proFavToggleBtn'); if (_fb) _fb.textContent = exists ? '❤️ في المفضلة' : '🤍 أضف للمفضلة';
  }

  const _favBtnEl = document.getElementById('proFavToggleBtn');
  if (_favBtnEl) _favBtnEl.addEventListener('click', () => {
    const favs = getFavorites();
    const idx = favs.findIndex((f) => f.surah === currentSurah && f.reciterId === currentReciter.id);
    if (idx >= 0) {
      favs.splice(idx, 1);
      toast('تمت الإزالة من المفضلة');
    } else {
      favs.unshift({
        surah: currentSurah,
        surahName: getCurrentSurahName(),
        reciterId: currentReciter.id,
        reciterName: currentReciter.name
      });
      toast('تمت الإضافة للمفضلة ❤️');
    }
    saveFavorites(favs);
  });

  function getPlaylists() {
    try { return JSON.parse(localStorage.getItem(PLAYLISTS_KEY) || '[]'); } catch { return []; }
  }

  function savePlaylists(list) {
    localStorage.setItem(PLAYLISTS_KEY, JSON.stringify(list));
    renderLibrary();
  }

  document.getElementById('createPlaylistBtn').addEventListener('click', () => {
    const input = document.getElementById('newPlaylistInput');
    const name = input.value.trim();
    if (!name) return;
    const pls = getPlaylists();
    pls.unshift({ id: Date.now(), name, items: [] });
    savePlaylists(pls);
    input.value = '';
    toast(`تم إنشاء قائمة «${name}»`);
  });

  const _plBtnEl = document.getElementById('proAddPlaylistBtn');
  if (_plBtnEl) _plBtnEl.addEventListener('click', () => {
    let pls = getPlaylists();
    if (!pls.length) {
      pls = [{ id: Date.now(), name: 'تلاواتي المختارة', items: [] }];
    }
    const target = pls[0];
    if (!target.items.some((i) => i.surah === currentSurah && i.reciterId === currentReciter.id)) {
      target.items.push({
        surah: currentSurah,
        surahName: getCurrentSurahName(),
        reciterId: currentReciter.id,
        reciterName: currentReciter.name
      });
      savePlaylists(pls);
      toast(`أضيفت إلى قائمة «${target.name}» ➕`);
    } else {
      toast('السورة موجودة بالفعل في القائمة');
    }
  });

  function renderLibrary() {
    const favs = getFavorites();
    const favBox = document.getElementById('favoritesBox');
    favBox.innerHTML = `<h4 style="margin:0 0 0.5rem;">❤️ المفضلة (${favs.length})</h4>` + (favs.length
      ? favs.map((f, i) => `<button type="button" class="pro-btn" style="margin:0.2rem;" data-play-fav="${i}">▶️ ${f.surahName} — ${f.reciterName.split('—')[0]}</button>`).join('')
      : '<p style="color:var(--text-muted); font-size:0.86rem; margin:0;">لم تضف سوراً للمفضلة بعد.</p>');

    favBox.querySelectorAll('[data-play-fav]').forEach((b) => {
      b.addEventListener('click', () => {
        const item = favs[Number(b.dataset.playFav)];
        if (!item) return;
        currentSurah = item.surah;
        const found = reciters.find((r) => r.id === item.reciterId);
        if (found) currentReciter = found;
        loadTrack(true);
      });
    });

    const pls = getPlaylists();
    const plBox = document.getElementById('playlistsBox');
    plBox.innerHTML = `<h4 style="margin:0.75rem 0 0.5rem;">🎵 قوائم التشغيل (${pls.length})</h4>` + (pls.length
      ? pls.map((p) => `<div style="padding:0.6rem 0.8rem; border:1px solid var(--border); border-radius:12px; margin-bottom:0.45rem;"><strong>${p.name}</strong> (${p.items.length} سورة)<div style="margin-top:0.4rem;">${p.items.map((it, idx) => `<button type="button" class="pro-btn" style="margin:0.15rem;" data-pl="${p.id}" data-idx="${idx}">▶️ ${it.surahName}</button>`).join('')}</div></div>`).join('')
      : '<p style="color:var(--text-muted); font-size:0.86rem; margin:0;">أنشئ قائمة تشغيل خاصة بك بالأعلى.</p>');

    plBox.querySelectorAll('[data-pl]').forEach((b) => {
      b.addEventListener('click', () => {
        const pl = pls.find((x) => String(x.id) === b.dataset.pl);
        const item = pl && pl.items[Number(b.dataset.idx)];
        if (!item) return;
        currentSurah = item.surah;
        const found = reciters.find((r) => r.id === item.reciterId);
        if (found) currentReciter = found;
        loadTrack(true);
      });
    });
  }

  // استمع وتابع + وضع تكرار الآيات للحفظ
  async function loadFollowVerses(surahNum) {
    const box = document.getElementById('followVersesBox');
    box.textContent = 'جاري تحميل الآيات...';
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/surah/${surahNum}/ar.alafasy`);
      const json = await res.json();
      if (json.code === 200 && json.data && Array.isArray(json.data.ayahs)) {
        followAyahs = json.data.ayahs;
        document.getElementById('repFromInput').max = String(followAyahs.length);
        document.getElementById('repToInput').max = String(followAyahs.length);
        document.getElementById('repToInput').value = String(Math.min(7, followAyahs.length));
        renderFollowVerses();
      }
    } catch {
      box.textContent = 'تعذر تحميل نص الآيات.';
    }
  }

  function renderFollowVerses() {
    const box = document.getElementById('followVersesBox');
    box.innerHTML = '';
    followAyahs.forEach((ayah, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'follow-verse-item' + (idx === followActiveIdx ? ' active-blue' : '');
      btn.dataset.fidx = String(idx);
      btn.textContent = `${ayah.text} ﴿${ayah.numberInSurah}﴾`;
      btn.addEventListener('click', () => {
        isAyahRepeatMode = false;
        playFollowAyahAt(idx, 1);
      });
      box.appendChild(btn);
    });
  }

  function playFollowAyahAt(idx, targetReps = 1) {
    if (idx < 0 || idx >= followAyahs.length) return;
    mainAudio.pause();
    followActiveIdx = idx;
    const ayah = followAyahs[idx];

    container.querySelectorAll('.follow-verse-item').forEach((el) => {
      el.classList.toggle('active-blue', Number(el.dataset.fidx) === idx);
    });
    const activeEl = container.querySelector(`.follow-verse-item[data-fidx="${idx}"]`);
    if (activeEl) activeEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    document.getElementById('proCurrentAyahBadge').textContent = `الآية ${ayah.numberInSurah} (تكرار ${repeatDoneCount + 1}/${targetReps})`;
    ayahAudio.src = ayah.audio;
    ayahAudio.play().catch(() => {});
    updateMiniPlayerVisibility();
  }

  ayahAudio.addEventListener('ended', () => {
    if (isAyahRepeatMode) {
      repeatDoneCount += 1;
      if (repeatDoneCount < repeatTargetCount) {
        playFollowAyahAt(followActiveIdx, repeatTargetCount);
        return;
      }
      repeatDoneCount = 0;
      const nextIdx = followActiveIdx + 1;
      if (nextIdx <= repeatTo - 1 && nextIdx < followAyahs.length) {
        playFollowAyahAt(nextIdx, repeatTargetCount);
      } else {
        setFollowBoxVisible(true);
    playFollowAyahAt(repeatFrom - 1, repeatTargetCount);
      }
    } else if (ayahAutoAdvance && followActiveIdx + 1 < followAyahs.length) {
      playFollowAyahAt(followActiveIdx + 1, 1);
    }
  });

  document.getElementById('startRepeatModeBtn').addEventListener('click', () => {
    if (!followAyahs.length) return;
    repeatFrom = Math.max(1, Math.min(followAyahs.length, Number(document.getElementById('repFromInput').value) || 1));
    repeatTo = Math.max(repeatFrom, Math.min(followAyahs.length, Number(document.getElementById('repToInput').value) || repeatFrom));
    repeatTargetCount = Number(document.getElementById('repCountSelect').value) || 3;
    repeatDoneCount = 0;
    isAyahRepeatMode = true;
    document.getElementById('repeatStatusText').textContent = `جاري تكرار الآيات من ${repeatFrom} إلى ${repeatTo} (${repeatTargetCount} مرات لكل آية)...`;
    setFollowBoxVisible(true);
    playFollowAyahAt(repeatFrom - 1, repeatTargetCount);
  });

  function setFollowBoxVisible(show) {
    const panel = document.getElementById('followWholePanel');
    const btn = document.getElementById('toggleFollowSectionBtn');
    if (!panel || !btn) return;
    panel.hidden = !show;
    btn.textContent = show ? '🙈 إغلاق قسم استمع وتابع الآيات' : '🔵 فتح قسم استمع وتابع الآيات';
    btn.classList.toggle('active', show);
  }

  document.getElementById('toggleFollowSectionBtn').addEventListener('click', () => {
    const panel = document.getElementById('followWholePanel');
    setFollowBoxVisible(panel.hidden);
  });

  document.getElementById('followPlayAyahsBtn').addEventListener('click', () => {
    setFollowBoxVisible(true);
    if (!followAyahs.length) return;
    isAyahRepeatMode = false;
    repeatDoneCount = 0;
    playFollowAyahAt(followActiveIdx >= 0 ? followActiveIdx : 0, 1);
  });

  document.getElementById('openInMushafBtn').addEventListener('click', () => {
    if (window.KonApp && window.KonApp.switchView) window.KonApp.switchView('quran');
  });

  // اقتراحات ذكية
  container.querySelectorAll('.smart-suggest-card').forEach((card) => {
    card.addEventListener('click', () => {
      currentSurah = Number(card.dataset.sugSurah) || 1;
      const q = card.dataset.sugQ || '';
      const found = reciters.find((r) => r.name.includes(q));
      if (found) currentReciter = found;
      loadTrack(true);
    });
  });

  // الإذاعات
  function renderRadios(filter = 'all') {
    const grid = document.getElementById('radioGrid');
    let list = radios;
    if (filter === 'haramain') {
      list = radios.filter((r) => r.name.includes('الحرم') || r.name.includes('مكة') || r.name.includes('المدينة') || isSaudiReciterName(r.name));
    } else if (filter === 'diverse') {
      list = radios.filter((r) => !isSaudiReciterName(r.name));
    }
    if (!list.length) {
      grid.innerHTML = '<p style="color:var(--text-muted);">لا توجد إذاعات متاحة حالياً.</p>';
      return;
    }
    grid.innerHTML = '';
    list.forEach((rad) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'radio-station-btn' + (currentReciter && currentReciter.id === rad.id ? ' active' : '');
      btn.innerHTML = `<span>${rad.name}</span><span class="radio-live-dot">● مباشر</span>`;
      btn.addEventListener('click', () => {
        currentReciter = rad;
        loadTrack(true);
        renderRadios(filter);
      });
      grid.appendChild(btn);
    });
  }

  document.getElementById('radioFilterPills').addEventListener('click', (e) => {
    const pill = e.target.closest('.listen-filter-pill');
    if (!pill) return;
    document.querySelectorAll('#radioFilterPills .listen-filter-pill').forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
    renderRadios(pill.dataset.rfilter || 'all');
  });

  // القراء والتصفية
  function renderReciterOptions(list) {
    const sel = document.getElementById('listenReciterSelect');
    filteredReciters = list.length ? list : reciters;
    sel.innerHTML = filteredReciters.map((r, idx) => `<option value="${idx}">${r.name}</option>`).join('');
  }

  function applyReciterFilters() {
    const q = (document.getElementById('listenReciterSearch').value || '').trim().toLowerCase();
    let list = reciters;
    if (activeQuickFilter === 'famous') {
      list = list.filter((r) => r.isFamous || isFamousReciterName(r.name));
    } else if (activeQuickFilter === 'saudi') {
      list = list.filter((r) => r.isSaudi || isSaudiReciterName(r.name));
    } else if (activeQuickFilter === 'riwayat') {
      list = list.filter((r) => !r.name.includes('حفص عن عاصم') && r.type !== 'radio');
    }
    if (q) {
      list = list.filter((r) => (r.name || '').toLowerCase().includes(q));
    }
    renderReciterOptions(list);
  }

  document.getElementById('listenFilterPills').addEventListener('click', (e) => {
    const pill = e.target.closest('.listen-filter-pill');
    if (!pill) return;
    document.querySelectorAll('#listenFilterPills .listen-filter-pill').forEach((p) => p.classList.remove('active'));
    pill.classList.add('active');
    activeQuickFilter = pill.dataset.lfilter || 'all';
    applyReciterFilters();
  });

  document.getElementById('listenReciterSearch').addEventListener('input', applyReciterFilters);

  document.getElementById('listenReciterSelect').addEventListener('change', (e) => {
    const chosen = filteredReciters[Number(e.target.value) || 0];
    if (chosen) {
      currentReciter = chosen;
      loadTrack(!mainAudio.paused);
    }
  });

  document.getElementById('listenSurahSelect').addEventListener('change', (e) => {
    currentSurah = Number(e.target.value) || 1;
    loadTrack(!mainAudio.paused);
  });

  async function loadSurahs() {
    try {
      const cached = localStorage.getItem(SURAHS_CACHE_KEY);
      if (cached) {
        surahs = JSON.parse(cached);
      } else {
        const res = await fetch('https://api.alquran.cloud/v1/surah');
        const json = await res.json();
        if (json.code === 200) {
          surahs = json.data;
          localStorage.setItem(SURAHS_CACHE_KEY, JSON.stringify(surahs));
        }
      }
      document.getElementById('listenSurahSelect').innerHTML = surahs
        .map((s) => `<option value="${s.number}">${s.number}. ${s.name} (${s.numberOfAyahs} آية)</option>`)
        .join('');
    } catch {}
  }

  async function loadAllAudioLibraries() {
    renderReciterOptions(reciters);
    try {
      const [arRes, radiosRes, risanRes, cdnRes, alqRes, q10Res] = await Promise.allSettled([
        fetch('https://www.mp3quran.net/api/v3/reciters?language=ar').then((r) => r.json()),
        fetch('https://www.mp3quran.net/api/v3/radios?language=ar').then((r) => r.json()),
        fetch('https://quran-json.risanb.com/audio/reciters.json').then((r) => r.json()),
        Promise.resolve(null),
        fetch('https://api.alquran.cloud/v1/edition?format=audio').then((r) => r.json()),
        fetch('https://qiraat10.com/api/v1/reciters?language=ar').then((r) => r.json())
      ]);

      const map = new Map();
      FALLBACK_RECITERS.forEach((r) => map.set(r.server, r));

      if (arRes.status === 'fulfilled' && arRes.value && Array.isArray(arRes.value.reciters)) {
        arRes.value.reciters.forEach((rec) => {
          if (!Array.isArray(rec.moshaf)) return;
          rec.moshaf.forEach((m) => {
            if (!m.server) return;
            const srv = normalizeServer(m.server);
            if (!map.has(srv)) {
              map.set(srv, {
                id: srv,
                name: `${rec.name} — ${m.name || 'حفص عن عاصم'}`,
                server: srv,
                isSaudi: isSaudiReciterName(rec.name),
                isFamous: isFamousReciterName(rec.name)
              });
            }
          });
        });
      }

      if (radiosRes.status === 'fulfilled' && radiosRes.value && Array.isArray(radiosRes.value.radios)) {
        radios = radiosRes.value.radios.map((rad) => ({
          id: `radio:${rad.url}`,
          type: 'radio',
          url: rad.url,
          name: rad.name
        }));
        renderRadios('all');
      }

      if (risanRes.status === 'fulfilled' && risanRes.value) {
        const list = Array.isArray(risanRes.value) ? risanRes.value : Object.values(risanRes.value);
        list.forEach((item) => {
          const tpl = item && (item.url || item.template || item.urlTemplate);
          if (!tpl) return;
          const key = `tpl:${tpl}`;
          if (!map.has(key)) {
            const label = item.name || item.reciter || item.englishName || 'قارئ';
            const reading = item.reading ? ` — ${item.reading}` : '';
            map.set(key, { id: key, type: 'template', template: tpl, name: `${label}${reading}` });
          }
        });
      }

      if (cdnRes.status === 'fulfilled' && Array.isArray(cdnRes.value)) {
        cdnRes.value.forEach((item) => {
          if (!item || !item.identifier) return;
          const key = `islamic:${item.identifier}`;
          if (!map.has(key)) {
            map.set(key, { id: key, type: 'islamic', identifier: item.identifier, name: `${item.name || item.englishName || item.identifier}` });
          }
        });
      }

      if (alqRes.status === 'fulfilled' && alqRes.value && Array.isArray(alqRes.value.data)) {
        alqRes.value.data.forEach((item) => {
          if (!item || !item.identifier) return;
          const key = `islamic:${item.identifier}`;
          if (!map.has(key)) {
            map.set(key, { id: key, type: 'islamic', identifier: item.identifier, name: `${item.name || item.englishName || item.identifier}` });
          }
        });
      }

      if (q10Res.status === 'fulfilled' && q10Res.value) {
        const qList = Array.isArray(q10Res.value.data) ? q10Res.value.data : (Array.isArray(q10Res.value) ? q10Res.value : []);
        qList.forEach((item) => {
          if (!item || !item.id) return;
          const key = `q10:${item.id}`;
          if (!map.has(key)) {
            const rName = item.name || item.arabic_name || `قارئ ${item.id}`;
            map.set(key, { id: key, type: 'qiraat10', qiraatId: item.id, name: `${rName} (القراءات العشر)`, isSaudi: isSaudiReciterName(rName) });
          }
        });
      }

      reciters = Array.from(map.values());
      renderReciterOptions(reciters);
      document.getElementById('listenCountBadge').textContent = `🎙️ متاح الآن: ${reciters.length} قارئ ورواية + ${radios.length} إذاعة مباشرة`;
    } catch {
      document.getElementById('listenCountBadge').textContent = `🎙️ متاح الآن: ${reciters.length} قارئ`;
    }
  }


  function syncCompareSelectors() {
    const aSel = document.getElementById('cmpReciterA');
    const bSel = document.getElementById('cmpReciterB');
    if (!aSel || !bSel || !reciters.length) return;
    const opts = reciters.filter((r) => r.type !== 'radio').slice(0, 60).map((r) => `<option value="${r.id}">${r.name}</option>`).join('');
    const prevA = aSel.value;
    const prevB = bSel.value;
    aSel.innerHTML = opts;
    bSel.innerHTML = opts;
    if (prevA) aSel.value = prevA;
    if (prevB) bSel.value = prevB;
    else if (bSel.options.length > 1) bSel.selectedIndex = 1;
  }

  function playCompareById(id) {
    const found = reciters.find((r) => r.id === id);
    if (!found) return;
    currentReciter = found;
    const sel = document.getElementById('listenReciterSelect');
    if (sel) sel.value = found.id;
    loadTrack(true, 0);
  }

  const cmpA = document.getElementById('cmpPlayA');
  const cmpB = document.getElementById('cmpPlayB');
  if (cmpA) cmpA.addEventListener('click', () => playCompareById(document.getElementById('cmpReciterA').value));
  if (cmpB) cmpB.addEventListener('click', () => playCompareById(document.getElementById('cmpReciterB').value));

  const voiceBtn = document.getElementById('listenVoiceMicBtn');
  const voiceOut = document.getElementById('listenVoiceTranscript');
  if (voiceBtn) {
    voiceBtn.addEventListener('click', () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        if (voiceOut) voiceOut.textContent = 'متصفحك لا يدعم التعرف الصوتي المباشر؛ يمكنك استخدام البحث النصي بالأعلى.';
        return;
      }
      const rec = new SR();
      rec.lang = 'ar-SA';
      if (voiceOut) voiceOut.textContent = '🎧 جاري الاستماع...';
      rec.onresult = (ev) => {
        const spoken = (ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '';
        if (voiceOut) voiceOut.textContent = `سمعتك تقول: «${spoken}»`;
        const matchedSurah = surahs.find((s) => spoken.includes(s.name.replace(/سُورَةُ\s*/g, '').trim()) || spoken.includes(s.name.replace(/^سورة\s+/, '')));
        if (matchedSurah) {
          currentSurah = matchedSurah.number;
          const sSel = document.getElementById('listenSurahSelect');
          if (sSel) sSel.value = String(currentSurah);
        }
        const matchedRec = reciters.find((r) => r.type !== 'radio' && spoken.split(/\s+/).some((w) => w.length > 2 && r.name.includes(w)));
        if (matchedRec) {
          currentReciter = matchedRec;
          const rSel = document.getElementById('listenReciterSelect');
          if (rSel) rSel.value = matchedRec.id;
        }
        if (matchedSurah || matchedRec) {
          loadTrack(true, 0);
          toast('تم تشغيل التلاوة المطابقة لطلبك الصوتي ✓');
        }
      };
      rec.onerror = () => {
        if (voiceOut) voiceOut.textContent = 'تعذر التقاط الصوت — تأكد من صلاحية الميكروفون.';
      };
      rec.start();
    });
  }

  const jamBtn = document.getElementById('jamCreateBtn');
  const jamBox = document.getElementById('jamStatusBox');
  if (jamBtn && jamBox) {
    jamBtn.addEventListener('click', () => {
      const host = (document.getElementById('jamHostName').value || '').trim() || 'مضيف الجلسة';
      const code = Math.random().toString(36).substring(2, 7).toUpperCase();
      const sName = getCurrentSurahName(currentSurah);
      const rName = (currentReciter && currentReciter.name) || 'القارئ';
      const shareUrl = `${window.location.origin}${window.location.pathname}?jam=${code}&surah=${currentSurah}#listen`;
      jamBox.hidden = false;
      jamBox.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.4rem;">
          <strong>جلسة استماع نشطة — رمز: ${code}</strong>
          <span class="listen-room-badge">المضيف: ${host}</span>
        </div>
        <p style="margin:0.45rem 0;">التلاوة المتزامنة: <strong>${sName}</strong> بصوت <strong>${rName}</strong></p>
        <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
          <button type="button" class="pro-btn pro-btn-main" id="jamPlaySyncBtn">▶️ تشغيل للجلسة</button>
          <button type="button" class="pro-btn" id="jamCopyLinkBtn">📋 نسخ رابط الدعوة</button>
        </div>
      `;
      document.getElementById('jamPlaySyncBtn').onclick = () => loadTrack(true, 0);
      document.getElementById('jamCopyLinkBtn').onclick = () => {
        navigator.clipboard.writeText(shareUrl).then(() => toast('تم نسخ رابط جلسة الاستماع ✓'));
      };
    });
  }

  const origRenderReciterOptions = renderReciterOptions;
  renderReciterOptions = function (list) {
    origRenderReciterOptions(list);
    syncCompareSelectors();
  };
  syncCompareSelectors();

  // التهيئة الأولية
  loadSurahs().then(() => {
    renderResumeCard();
    renderLibrary();
    loadTrack(false);
    loadAllAudioLibraries();
  });

  // واجهة تحكم داخلية للشريط السفلي والعلوي دون إيقاف الصوت
  function activateListenPanel(panelKey) {
    const target = panelKey === 'favorites' ? 'library' : (panelKey || 'reciters');
    const panelEl = container.querySelector(`#lpanel-${target}`);
    if (!panelEl) return;
    container.querySelectorAll('.listen-subpanel[id^="lpanel-"]').forEach((p) => {
      p.hidden = p.id !== `lpanel-${target}`;
    });
    container.querySelectorAll('.listen-quick-tile').forEach((t) => {
      t.classList.toggle('active', t.dataset.lpanel === target);
    });
    const section = document.getElementById('lpanel-' + target);
    if (section) section.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  window.KonListen = {
    setPanel: activateListenPanel
  };
})();