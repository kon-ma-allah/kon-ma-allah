/* قسم المصحف الشريف التفاعلي وخطط الختمة — ملف مستقل (quran.js) */
(function () {
  const container = document.getElementById('view-quran');
  if (!container) return;

  const SURAHS_CACHE_KEY = 'kon_quran_surahs_v1';
  const BOOKMARK_KEY = 'kon_quran_bookmark_v1';
  const KHATMA_KEY = 'kon_quran_khatma_v1';
  const STATS_KEY = 'kon_quran_stats_v1';
  const RECITERS_CACHE_KEY = 'kon_quran_reciters_v1';

  const CURATED_RECITERS = [
    { identifier: 'ar.alafasy', name: 'مشاري راشد العفاسي' },
    { identifier: 'ar.husary', name: 'محمود خليل الحصري' },
    { identifier: 'ar.minshawi', name: 'محمد صديق المنشاوي' },
    { identifier: 'ar.abdulbasitmurattal', name: 'عبد الباسط عبد الصمد (مرتل)' },
    { identifier: 'ar.abdurrahmaansudais', name: 'عبد الرحمن السديس' },
    { identifier: 'ar.mahermuaiqly', name: 'ماهر المعيقلي' },
    { identifier: 'ar.shaatree', name: 'أبو بكر الشاطري' },
    { identifier: 'ar.ahmedajamy', name: 'أحمد بن علي العجمي' },
    { identifier: 'ar.hudhaify', name: 'علي بن عبد الرحمن الحذيفي' },
    { identifier: 'ar.muhammadayyoub', name: 'محمد أيوب' },
    { identifier: 'ar.muhammadjibreel', name: 'محمد جبريل' },
    { identifier: 'ar.saoodshuraym', name: 'سعود الشريم' }
  ];

  let surahs = [];
  let allReciters = [...CURATED_RECITERS];
  let currentMode = 'surah'; // 'surah' | 'page'
  let currentSurah = 1;
  let currentPage = 1;
  let currentAyahs = [];
  let selectedAyah = null;
  let selectedWord = '';
  let currentReciter = 'ar.alafasy';
  let fontSize = 1.58;
  let isPaperMode = false;
  let isPlayingContinuous = false;
  let playingIndex = -1;
  const audioEl = new Audio();

  function toast(msg) {
    if (window.KonApp && typeof window.KonApp.showToast === 'function') {
      window.KonApp.showToast(msg);
    }
  }

  function getMonthKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function getTodayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function loadStats() {
    try {
      const raw = JSON.parse(localStorage.getItem(STATS_KEY) || '{}');
      const mKey = getMonthKey();
      const tKey = getTodayKey();
      if (raw.monthKey !== mKey) {
        return {
          monthKey: mKey,
          pagesThisMonth: 0,
          todayKey: tKey,
          pagesToday: 0,
          ayahsListened: raw.ayahsListened || 0,
          streakDays: raw.streakDays || 0,
          lastActiveDay: raw.lastActiveDay || ''
        };
      }
      if (raw.todayKey !== tKey) {
        raw.todayKey = tKey;
        raw.pagesToday = 0;
      }
      return raw;
    } catch {
      return { monthKey: getMonthKey(), pagesThisMonth: 0, todayKey: getTodayKey(), pagesToday: 0, ayahsListened: 0, streakDays: 0, lastActiveDay: '' };
    }
  }

  function saveStats(stats) {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  }

  function recordPageRead(count = 1) {
    const stats = loadStats();
    const tKey = getTodayKey();
    stats.pagesThisMonth = (stats.pagesThisMonth || 0) + count;
    stats.pagesToday = (stats.pagesToday || 0) + count;
    if (stats.lastActiveDay !== tKey) {
      stats.streakDays = (stats.streakDays || 0) + 1;
      stats.lastActiveDay = tKey;
    }
    saveStats(stats);
    renderMonthlyStats();
  }

  function recordAyahListened() {
    const stats = loadStats();
    stats.ayahsListened = (stats.ayahsListened || 0) + 1;
    saveStats(stats);
    renderMonthlyStats();
  }

  // بناء الواجهة الرئيسية للقسم
  container.innerHTML = `
    <div class="quran-header">
      <div>
        <h2>📖 المصحف الشريف التفاعلي وخطط الختمة</h2>
        <p>اقرأ بتدبر، اضغط على أي كلمة لنطقها أو أي آية لتفسيرها والاستماع لها، وتابع خطة ختمتك وإحصاءاتك</p>
      </div>
      <button type="button" class="back-home-btn" id="quranBackHomeBtn">🏠 العودة للرئيسية</button>
    </div>

    <div class="quran-tabs" role="tablist">
      <button type="button" class="quran-tab-btn active" data-qtab="reader">📖 المصحف التفاعلي</button>
      <button type="button" class="quran-tab-btn" data-qtab="listen">🎧 قسم الاستماع</button>
      <button type="button" class="quran-tab-btn" data-qtab="khatma">📅 خطط الختمة</button>
      <button type="button" class="quran-tab-btn" data-qtab="stats">📊 إحصاءات القراءة</button>
    </div>

    <!-- التبويب 1: المصحف التفاعلي -->
    <section class="quran-panel" id="qpanel-reader">
      <div id="quranResumeBanner" class="quran-resume-banner" hidden>
        <span id="quranResumeText">🔖 توقفت سابقاً عند...</span>
        <button type="button" class="q-btn q-btn-primary" id="quranResumeBtn">متابعة القراءة</button>
      </div>

      <div class="quran-card">
        <div class="quran-controls-grid">
          <div class="quran-field">
            <label for="quranSurahSelect">السورة (114 سورة)</label>
            <select id="quranSurahSelect" class="quran-select"></select>
          </div>
          <div class="quran-field">
            <label for="quranPageInput">رقم الصفحة (1 - 604)</label>
            <div style="display:flex; gap:0.4rem;">
              <input id="quranPageInput" type="number" min="1" max="604" value="1" class="quran-input" />
              <button type="button" id="quranGoPageBtn" class="q-btn">انتقال</button>
            </div>
          </div>

        </div>

        <div class="quran-toolbar">
          <div class="quran-btn-group">
            <button type="button" id="qFontMinusBtn" class="q-btn" title="تصغير الخط">A-</button>
            <button type="button" id="qFontPlusBtn" class="q-btn" title="تكبير الخط">A+</button>
            <button type="button" id="qPaperToggleBtn" class="q-btn">📜 ورق المصحف</button>
          </div>
          <div class="quran-btn-group">
            <button type="button" id="qMarkPageReadBtn" class="q-btn">✅ احتساب الصفحة في وردي</button>
          </div>
        </div>
      </div>

      <div class="quran-layout">
        <div class="mushaf-surface" id="mushafSurface">
          <div class="mushaf-meta-bar">
            <span id="mushafMetaTitle">جاري التحميل...</span>
            <span id="mushafMetaJuz">--</span>
          </div>
          <div id="mushafBismillah" class="mushaf-bismillah" hidden>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
          <div id="mushafTextFlow" class="mushaf-text-flow">جاري تحميل الآيات الكريمة...</div>
          <div class="mushaf-page-footer">
            <button type="button" id="qPrevUnitBtn" class="q-btn">⬅️ السابق</button>
            <span id="qUnitIndicator" style="color:var(--text-muted); font-size:0.88rem;">--</span>
            <button type="button" id="qNextUnitBtn" class="q-btn">التالي ➡️</button>
          </div>
        </div>

        <aside class="inspector-card" aria-label="نطق الكلمة والتفسير">
          <h3>✨ نطق الكلمة والتفسير</h3>
          <p id="inspectorHint" style="color:var(--text-muted); font-size:0.88rem; margin:0 0 0.75rem;">
            اضغط على أي كلمة أو آية في المصحف لسماع نطقها وقراءة التفسير الميسّر.
          </p>

          <div id="inspectorWordBox" class="inspector-word-box" hidden>
            <div>
              <small style="color:var(--text-muted); display:block;">الكلمة المحددة:</small>
              <span id="inspectorWordText" class="inspector-word-text"></span>
            </div>
            <button type="button" id="pronounceWordBtn" class="q-btn q-btn-primary">🔊 نطق</button>
          </div>

          <div id="inspectorAyahControls" hidden>
            <div style="display:flex; gap:0.45rem; flex-wrap:wrap; margin-bottom:0.65rem;">
              <button type="button" id="playSingleAyahBtn" class="q-btn q-btn-primary">🔊 استماع للآية</button>
              <button type="button" id="bookmarkAyahBtn" class="q-btn">🔖 حفظ علامة وقف</button>
            </div>
            <div id="inspectorAyahRef" style="font-weight:700; color:var(--accent); font-size:0.9rem;"></div>
            <div id="inspectorTafsirBox" class="inspector-tafsir-box">جاري جلب التفسير الميسّر...</div>
          </div>
        </aside>
      </div>
    </section>

    <!-- التبويب 2: قسم الاستماع المستقل -->
    <section class="quran-panel" id="qpanel-listen" hidden>
      <div class="listen-studio-card">
        <h3 style="margin-top:0;">🎧 قسم الاستماع للقرآن الكريم</h3>
        <p style="color:var(--text-muted); font-size:0.9rem; margin-top:0;">اختر السورة والقارئ واستمع للتلاوة المتواصلة مع عرض الآية وتكرارها أو ضبط مؤقت النوم.</p>

        <div class="quran-controls-grid">
          <div class="quran-field">
            <label for="listenSurahSelect">السورة (114 سورة)</label>
            <select id="listenSurahSelect" class="quran-select"></select>
          </div>
          <div class="quran-field">
            <label for="quranReciterSearch">بحث عن قارئ</label>
            <input id="quranReciterSearch" type="text" placeholder="اكتب اسم القارئ..." class="quran-input" />
          </div>
          <div class="quran-field">
            <label for="quranReciterSelect">القارئ المختار</label>
            <select id="quranReciterSelect" class="quran-select"></select>
          </div>
          <div class="quran-field">
            <label for="listenSleepSelect">مؤقت النوم</label>
            <select id="listenSleepSelect" class="quran-select">
              <option value="0">بدون مؤقت</option>
              <option value="10">إيقاف بعد 10 دقائق</option>
              <option value="20">إيقاف بعد 20 دقيقة</option>
              <option value="30">إيقاف بعد 30 دقيقة</option>
            </select>
          </div>
        </div>

        <div class="listen-now-box">
          <div class="listen-now-ref" id="listenNowRef">اختر سورة واضغط تشغيل للاستماع</div>
          <div class="listen-now-ayah" id="listenNowAyah">﴿ وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا ﴾</div>
          <div class="listen-controls-bar">
            <button type="button" id="listenPrevBtn" class="q-btn">⏮️ الآية السابقة</button>
            <button type="button" id="qPlayContinuousBtn" class="listen-play-main">▶️ تشغيل السورة</button>
            <button type="button" id="listenNextBtn" class="q-btn">⏭️ الآية التالية</button>
            <button type="button" id="listenLoopBtn" class="q-btn">🔁 تكرار الآية: متوقف</button>
          </div>
        </div>

        <div id="listenAyahList" class="listen-ayah-list"></div>
      </div>
    </section>

    <!-- التبويب 3: خطط الختمة -->
    <section class="quran-panel" id="qpanel-khatma" hidden>
      <div class="quran-card">
        <h3 style="margin-top:0;">📅 صمّم خطة ختمتك للقرآن الكريم (604 صفحة)</h3>
        <p style="color:var(--text-muted); font-size:0.92rem;">اختر المدة المناسبة لك ليحسب التطبيق وردك اليومي وبعد كل صلاة تلقائياً.</p>

        <div class="khatma-presets">
          <button type="button" class="khatma-preset-btn" data-days="15">ختمة 15 يوماً</button>
          <button type="button" class="khatma-preset-btn active" data-days="30">ختمة 30 يوماً (شهر)</button>
          <button type="button" class="khatma-preset-btn" data-days="60">ختمة 60 يوماً</button>
          <div style="display:flex; align-items:center; gap:0.4rem;">
            <input type="number" id="khatmaCustomDays" min="1" max="365" value="30" class="quran-input" style="width:95px;" />
            <button type="button" id="khatmaApplyDaysBtn" class="q-btn q-btn-primary">تطبيق</button>
          </div>
        </div>

        <div class="khatma-stats-grid">
          <div class="q-stat-box">
            <span class="q-stat-val" id="khatmaDailyPages">21</span>
            <span class="q-stat-lbl">صفحة يومياً</span>
          </div>
          <div class="q-stat-box">
            <span class="q-stat-val" id="khatmaPerPrayer">4</span>
            <span class="q-stat-lbl">صفحات تقريباً بعد كل صلاة</span>
          </div>
          <div class="q-stat-box">
            <span class="q-stat-val" id="khatmaPagesDone">0 / 604</span>
            <span class="q-stat-lbl">إجمالي الصفحات المنجزة</span>
          </div>
          <div class="q-stat-box">
            <span class="q-stat-val" id="khatmaDaysLeft">30</span>
            <span class="q-stat-lbl">يوم متبقٍ</span>
          </div>
        </div>

        <div class="q-progress-track">
          <div id="khatmaProgressFill" class="q-progress-fill" style="width:0%"></div>
        </div>

        <div style="display:flex; gap:0.6rem; flex-wrap:wrap; margin-top:0.85rem;">
          <button type="button" id="khatmaCompleteWirdBtn" class="q-btn q-btn-primary">✅ أتممت ورد اليوم</button>
          <button type="button" id="khatmaOpenCurrentPageBtn" class="q-btn">📖 افتح صفحة الورد الحالي في المصحف</button>
          <button type="button" id="khatmaResetBtn" class="q-btn">↺ بدء ختمة جديدة</button>
        </div>
      </div>
    </section>

    <!-- التبويب 3: إحصاءات القراءة الشهرية -->
    <section class="quran-panel" id="qpanel-stats" hidden>
      <div class="quran-card">
        <h3 style="margin-top:0;">📊 إحصاءاتك القرآنية لهذا الشهر</h3>
        <div class="monthly-stats-grid">
          <div class="q-stat-box">
            <span class="q-stat-val" id="statPagesToday">0</span>
            <span class="q-stat-lbl">صفحات قرأتها اليوم</span>
          </div>
          <div class="q-stat-box">
            <span class="q-stat-val" id="statPagesMonth">0</span>
            <span class="q-stat-lbl">صفحات هذا الشهر</span>
          </div>
          <div class="q-stat-box">
            <span class="q-stat-val" id="statEstHasanat">0</span>
            <span class="q-stat-lbl">حسنات تقديرية (الحرف بـ10)</span>
          </div>
          <div class="q-stat-box">
            <span class="q-stat-val" id="statStreakDays">0 يوم</span>
            <span class="q-stat-lbl">سلسلة المواظبة</span>
          </div>
          <div class="q-stat-box">
            <span class="q-stat-val" id="statAyahsListened">0</span>
            <span class="q-stat-lbl">آيات استمعت لها</span>
          </div>
        </div>
      </div>
    </section>
  `;

  // التنقل بين التبويبات
  document.getElementById('quranBackHomeBtn').addEventListener('click', () => {
    stopContinuousAudio();
    if (window.KonApp && window.KonApp.switchView) window.KonApp.switchView('home');
  });

  container.querySelectorAll('.quran-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.quran-tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.getAttribute('data-qtab');
      container.querySelectorAll('.quran-panel').forEach((p) => {
        p.hidden = p.id !== `qpanel-${target}`;
      });
      if (target === 'stats') renderMonthlyStats();
      if (target === 'khatma') renderKhatma();
    });
  });

  // تحميل السور الـ 114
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
      const optionsHtml = surahs
        .map((s) => `<option value="${s.number}">${s.number}. ${s.name} (${s.numberOfAyahs} آية)</option>`)
        .join('');
      document.getElementById('quranSurahSelect').innerHTML = optionsHtml;
      document.getElementById('listenSurahSelect').innerHTML = optionsHtml;
    } catch {
      toast('تعذر تحميل قائمة السور، تأكد من الاتصال بالإنترنت');
    }
  }

  // تحميل قائمة القراء (الأشهر + قائمة الموسوعة الصوتية)
  async function loadReciters() {
    populateReciterSelect(allReciters);
    try {
      const cached = localStorage.getItem(RECITERS_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          mergeReciters(parsed);
          return;
        }
      }
      const res = await fetch('https://api.alquran.cloud/v1/edition?format=audio&language=ar');
      const json = await res.json();
      if (json.code === 200 && Array.isArray(json.data)) {
        const list = json.data.map((r) => ({
          identifier: r.identifier,
          name: r.name || r.englishName
        }));
        localStorage.setItem(RECITERS_CACHE_KEY, JSON.stringify(list));
        mergeReciters(list);
      }
    } catch {
      // الاعتماد على القائمة المنتقاة
    }
  }

  function mergeReciters(extraList) {
    const map = new Map();
    CURATED_RECITERS.forEach((r) => map.set(r.identifier, r));
    extraList.forEach((r) => {
      if (!map.has(r.identifier)) map.set(r.identifier, r);
    });
    allReciters = Array.from(map.values());
    populateReciterSelect(allReciters);
  }

  function populateReciterSelect(list) {
    const sel = document.getElementById('quranReciterSelect');
    sel.innerHTML = list
      .map((r) => `<option value="${r.identifier}" ${r.identifier === currentReciter ? 'selected' : ''}>${r.name}</option>`)
      .join('');
  }

  document.getElementById('quranReciterSearch').addEventListener('input', (e) => {
    const q = e.target.value.trim();
    const filtered = q ? allReciters.filter((r) => r.name.includes(q) || r.identifier.includes(q)) : allReciters;
    populateReciterSelect(filtered.length ? filtered : allReciters);
  });

  document.getElementById('quranReciterSelect').addEventListener('change', (e) => {
    currentReciter = e.target.value;
    if (currentMode === 'surah') fetchSurah(currentSurah);
    else fetchPage(currentPage);
  });

  // جلب سورة أو صفحة
  async function fetchSurah(num) {
    currentMode = 'surah';
    currentSurah = Math.max(1, Math.min(114, Number(num) || 1));
    document.getElementById('quranSurahSelect').value = String(currentSurah);
    document.getElementById('listenSurahSelect').value = String(currentSurah);
    const flow = document.getElementById('mushafTextFlow');
    flow.textContent = 'جاري تحميل الآيات الكريمة...';
    stopContinuousAudio();

    try {
      const res = await fetch(`https://api.alquran.cloud/v1/surah/${currentSurah}/${currentReciter}`);
      const json = await res.json();
      if (json.code === 200 && json.data) {
        currentAyahs = json.data.ayahs.map((a) => ({
          ...a,
          surahName: json.data.name,
          surahNumber: json.data.number
        }));
        const firstPage = currentAyahs[0]?.page || 1;
        currentPage = firstPage;
        document.getElementById('quranPageInput').value = String(firstPage);
        document.getElementById('mushafMetaTitle').textContent = `${json.data.name} • ${json.data.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}`;
        document.getElementById('mushafMetaJuz').textContent = `صفحة ${firstPage} • الجزء ${currentAyahs[0]?.juz || 1}`;
        document.getElementById('qUnitIndicator').textContent = `سورة ${currentSurah} من 114`;
        document.getElementById('mushafBismillah').hidden = currentSurah === 1 || currentSurah === 9;
        renderAyahs();
        saveBookmark({ mode: 'surah', surah: currentSurah, page: firstPage, label: json.data.name });
      }
    } catch {
      flow.textContent = 'تعذر تحميل السورة. يرجى التحقق من اتصال الإنترنت والمحاولة مرة أخرى.';
    }
  }

  async function fetchPage(pageNum) {
    currentMode = 'page';
    currentPage = Math.max(1, Math.min(604, Number(pageNum) || 1));
    document.getElementById('quranPageInput').value = String(currentPage);
    const flow = document.getElementById('mushafTextFlow');
    flow.textContent = 'جاري تحميل الصفحة...';
    stopContinuousAudio();

    try {
      const res = await fetch(`https://api.alquran.cloud/v1/page/${currentPage}/${currentReciter}`);
      const json = await res.json();
      if (json.code === 200 && json.data) {
        currentAyahs = json.data.ayahs.map((a) => ({
          ...a,
          surahName: a.surah ? a.surah.name : '',
          surahNumber: a.surah ? a.surah.number : 1
        }));
        const firstAyah = currentAyahs[0];
        if (firstAyah && firstAyah.surahNumber) {
          currentSurah = firstAyah.surahNumber;
          document.getElementById('quranSurahSelect').value = String(currentSurah);
    document.getElementById('listenSurahSelect').value = String(currentSurah);
        }
        document.getElementById('mushafMetaTitle').textContent = firstAyah?.surahName ? `${firstAyah.surahName}` : `صفحة ${currentPage}`;
        document.getElementById('mushafMetaJuz').textContent = `صفحة ${currentPage} • الجزء ${firstAyah?.juz || 1}`;
        document.getElementById('qUnitIndicator').textContent = `صفحة ${currentPage} من 604`;
        document.getElementById('mushafBismillah').hidden = true;
        renderAyahs();
        saveBookmark({ mode: 'page', surah: currentSurah, page: currentPage, label: `صفحة ${currentPage} (${firstAyah?.surahName || ''})` });
      }
    } catch {
      flow.textContent = 'تعذر تحميل الصفحة. يرجى التحقق من اتصال الإنترنت.';
    }
  }

  function renderAyahs() {
    const flow = document.getElementById('mushafTextFlow');
    flow.innerHTML = '';
    currentAyahs.forEach((ayah, idx) => {
      const ayahSpan = document.createElement('span');
      ayahSpan.className = 'q-ayah-span';
      ayahSpan.dataset.idx = String(idx);

      let text = ayah.text || '';
      if (currentMode === 'surah' && currentSurah !== 1 && idx === 0 && text.startsWith('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ')) {
        text = text.replace('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', '').trim();
      }

      const words = text.split(/\s+/).filter(Boolean);
      words.forEach((w, wIdx) => {
        const wSpan = document.createElement('span');
        wSpan.className = 'q-word';
        wSpan.textContent = w;
        wSpan.addEventListener('click', (ev) => {
          ev.stopPropagation();
          selectAyahAndWord(idx, w, wSpan);
        });
        ayahSpan.appendChild(wSpan);
        if (wIdx < words.length - 1) ayahSpan.appendChild(document.createTextNode(' '));
      });

      const numSpan = document.createElement('span');
      numSpan.className = 'q-ayah-num';
      numSpan.textContent = `﴿${ayah.numberInSurah}﴾`;
      ayahSpan.appendChild(numSpan);

      ayahSpan.addEventListener('click', () => {
        selectAyahAndWord(idx, '', null);
      });

      flow.appendChild(ayahSpan);
      flow.appendChild(document.createTextNode(' '));
    });
    renderListenList();
  }

  async function selectAyahAndWord(idx, word, wordEl) {
    selectedAyah = currentAyahs[idx];
    if (!selectedAyah) return;

    container.querySelectorAll('.q-ayah-span').forEach((el) => el.classList.remove('active-ayah'));
    const targetAyahEl = container.querySelector(`.q-ayah-span[data-idx="${idx}"]`);
    if (targetAyahEl) targetAyahEl.classList.add('active-ayah');

    container.querySelectorAll('.q-word').forEach((el) => el.classList.remove('selected-word'));
    if (word && wordEl) {
      wordEl.classList.add('selected-word');
      selectedWord = word;
      document.getElementById('inspectorWordBox').hidden = false;
      document.getElementById('inspectorWordText').textContent = word;
      speakArabicWord(word);
    } else {
      selectedWord = '';
      document.getElementById('inspectorWordBox').hidden = true;
    }

    document.getElementById('inspectorHint').hidden = true;
    document.getElementById('inspectorAyahControls').hidden = false;
    document.getElementById('inspectorAyahRef').textContent = `${selectedAyah.surahName || ''} • آية ${selectedAyah.numberInSurah}`;

    const tafsirBox = document.getElementById('inspectorTafsirBox');
    tafsirBox.textContent = 'جاري جلب التفسير الميسّر...';
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/ayah/${selectedAyah.number}/ar.muyassar`);
      const json = await res.json();
      tafsirBox.textContent = json.code === 200 && json.data ? json.data.text : 'تعذر جلب التفسير حالياً.';
    } catch {
      tafsirBox.textContent = 'تعذر جلب التفسير الميسّر.';
    }
  }

  function speakArabicWord(word) {
    if (!word || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(word);
      utter.lang = 'ar-SA';
      utter.rate = 0.82;
      window.speechSynthesis.speak(utter);
    } catch {
      // تجاهل
    }
  }

  document.getElementById('pronounceWordBtn').addEventListener('click', () => {
    if (selectedWord) speakArabicWord(selectedWord);
  });

  document.getElementById('playSingleAyahBtn').addEventListener('click', () => {
    if (!selectedAyah || !selectedAyah.audio) {
      toast('لا يتوفر ملف صوتي لهذه الآية حالياً');
      return;
    }
    stopContinuousAudio();
    audioEl.src = selectedAyah.audio;
    audioEl.play().then(() => recordAyahListened()).catch(() => toast('تعذر تشغيل الصوت'));
  });

  document.getElementById('bookmarkAyahBtn').addEventListener('click', () => {
    if (!selectedAyah) return;
    saveBookmark({
      mode: currentMode,
      surah: currentSurah,
      page: selectedAyah.page || currentPage,
      label: `${selectedAyah.surahName || ''} • آية ${selectedAyah.numberInSurah}`
    });
    toast('تم حفظ علامة الوقف بنجاح 🔖');
  });

  function saveBookmark(bm) {
    localStorage.setItem(BOOKMARK_KEY, JSON.stringify(bm));
    renderResumeBanner();
  }

  function renderResumeBanner() {
    try {
      const bm = JSON.parse(localStorage.getItem(BOOKMARK_KEY) || 'null');
      const banner = document.getElementById('quranResumeBanner');
      if (bm && bm.label) {
        banner.hidden = false;
        document.getElementById('quranResumeText').textContent = `🔖 آخر موضع قراءة: ${bm.label}`;
      }
    } catch {
      // تجاهل
    }
  }

  document.getElementById('quranResumeBtn').addEventListener('click', () => {
    try {
      const bm = JSON.parse(localStorage.getItem(BOOKMARK_KEY) || 'null');
      if (!bm) return;
      if (bm.mode === 'page') fetchPage(bm.page);
      else fetchSurah(bm.surah);
    } catch {
      // تجاهل
    }
  });

  // قسم الاستماع المستقل والتشغيل المتواصل
  let isLoopingAyah = false;
  let sleepTimerId = null;

  function renderListenList() {
    const listEl = document.getElementById('listenAyahList');
    if (!listEl) return;
    listEl.innerHTML = '';
    currentAyahs.forEach((ayah, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'listen-ayah-item' + (idx === playingIndex ? ' active' : '');
      btn.dataset.lidx = String(idx);
      btn.innerHTML = `<span>${ayah.text}</span><span style="color:var(--accent); font-family:'Cairo',sans-serif; font-size:0.85rem; flex-shrink:0;">(${ayah.numberInSurah})</span>`;
      btn.addEventListener('click', () => {
        isPlayingContinuous = true;
        document.getElementById('qPlayContinuousBtn').textContent = '⏸️ إيقاف التلاوة';
        playAyahAtIndex(idx);
      });
      listEl.appendChild(btn);
    });
    if (currentAyahs.length && playingIndex < 0) {
      const first = currentAyahs[0];
      document.getElementById('listenNowRef').textContent = `${first.surahName || ''} • آية ${first.numberInSurah}`;
      document.getElementById('listenNowAyah').textContent = first.text;
    }
  }

  function stopContinuousAudio() {
    isPlayingContinuous = false;
    playingIndex = -1;
    audioEl.pause();
    document.getElementById('qPlayContinuousBtn').textContent = '▶️ تشغيل السورة';
    container.querySelectorAll('.q-ayah-span').forEach((el) => el.classList.remove('playing-ayah'));
    container.querySelectorAll('.listen-ayah-item').forEach((el) => el.classList.remove('active'));
  }

  function playAyahAtIndex(idx) {
    if (!isPlayingContinuous || idx < 0 || idx >= currentAyahs.length) {
      stopContinuousAudio();
      return;
    }
    playingIndex = idx;
    const ayah = currentAyahs[idx];
    container.querySelectorAll('.q-ayah-span').forEach((el) => el.classList.remove('playing-ayah'));
    const el = container.querySelector(`.q-ayah-span[data-idx="${idx}"]`);
    if (el) el.classList.add('playing-ayah');

    container.querySelectorAll('.listen-ayah-item').forEach((item) => {
      item.classList.toggle('active', Number(item.dataset.lidx) === idx);
    });
    const activeListenItem = container.querySelector(`.listen-ayah-item[data-lidx="${idx}"]`);
    if (activeListenItem) activeListenItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    document.getElementById('listenNowRef').textContent = `${ayah.surahName || ''} • آية ${ayah.numberInSurah}`;
    document.getElementById('listenNowAyah').textContent = ayah.text;

    if (ayah && ayah.audio) {
      audioEl.src = ayah.audio;
      audioEl.play().then(() => recordAyahListened()).catch(() => stopContinuousAudio());
    } else {
      playAyahAtIndex(idx + 1);
    }
  }

  audioEl.addEventListener('ended', () => {
    if (isPlayingContinuous) {
      if (isLoopingAyah) playAyahAtIndex(playingIndex);
      else playAyahAtIndex(playingIndex + 1);
    }
  });

  document.getElementById('qPlayContinuousBtn').addEventListener('click', () => {
    if (isPlayingContinuous) {
      stopContinuousAudio();
    } else {
      if (!currentAyahs.length) return;
      isPlayingContinuous = true;
      document.getElementById('qPlayContinuousBtn').textContent = '⏸️ إيقاف التلاوة';
      playAyahAtIndex(playingIndex >= 0 ? playingIndex : 0);
    }
  });

  document.getElementById('listenPrevBtn').addEventListener('click', () => {
    if (!currentAyahs.length) return;
    isPlayingContinuous = true;
    document.getElementById('qPlayContinuousBtn').textContent = '⏸️ إيقاف التلاوة';
    playAyahAtIndex(Math.max(0, (playingIndex >= 0 ? playingIndex : 0) - 1));
  });

  document.getElementById('listenNextBtn').addEventListener('click', () => {
    if (!currentAyahs.length) return;
    isPlayingContinuous = true;
    document.getElementById('qPlayContinuousBtn').textContent = '⏸️ إيقاف التلاوة';
    playAyahAtIndex(Math.min(currentAyahs.length - 1, (playingIndex >= 0 ? playingIndex : 0) + 1));
  });

  document.getElementById('listenLoopBtn').addEventListener('click', () => {
    isLoopingAyah = !isLoopingAyah;
    document.getElementById('listenLoopBtn').textContent = isLoopingAyah ? '🔁 تكرار الآية: مفعّل' : '🔁 تكرار الآية: متوقف';
  });

  document.getElementById('listenSleepSelect').addEventListener('change', (e) => {
    if (sleepTimerId) clearTimeout(sleepTimerId);
    const mins = Number(e.target.value) || 0;
    if (mins > 0) {
      sleepTimerId = setTimeout(() => {
        stopContinuousAudio();
        toast('تم إيقاف التلاوة تلقائياً حسب مؤقت النوم 🌙');
      }, mins * 60000);
      toast(`تم ضبط مؤقت النوم على ${mins} دقيقة ⏱️`);
    }
  });

  document.getElementById('listenSurahSelect').addEventListener('change', (e) => {
    fetchSurah(e.target.value);
  });

  // أدوات التحكم بالمصحف
  document.getElementById('quranSurahSelect').addEventListener('change', (e) => fetchSurah(e.target.value));
  document.getElementById('quranGoPageBtn').addEventListener('click', () => fetchPage(document.getElementById('quranPageInput').value));
  document.getElementById('qPrevUnitBtn').addEventListener('click', () => {
    if (currentMode === 'page') fetchPage(Math.max(1, currentPage - 1));
    else fetchSurah(Math.max(1, currentSurah - 1));
  });
  document.getElementById('qNextUnitBtn').addEventListener('click', () => {
    if (currentMode === 'page') fetchPage(Math.min(604, currentPage + 1));
    else fetchSurah(Math.min(114, currentSurah + 1));
  });

  document.getElementById('qFontPlusBtn').addEventListener('click', () => {
    fontSize = Math.min(2.35, +(fontSize + 0.14).toFixed(2));
    document.getElementById('mushafTextFlow').style.setProperty('--mushaf-font-size', `${fontSize}rem`);
  });

  document.getElementById('qFontMinusBtn').addEventListener('click', () => {
    fontSize = Math.max(1.15, +(fontSize - 0.14).toFixed(2));
    document.getElementById('mushafTextFlow').style.setProperty('--mushaf-font-size', `${fontSize}rem`);
  });

  document.getElementById('qPaperToggleBtn').addEventListener('click', () => {
    isPaperMode = !isPaperMode;
    document.getElementById('mushafSurface').classList.toggle('paper-mode', isPaperMode);
  });

  document.getElementById('qMarkPageReadBtn').addEventListener('click', () => {
    recordPageRead(1);
    toast('تقبّل اللَّه! تم احتساب الصفحة في إحصاءاتك اليومية 🌟');
  });

  // خطط الختمة
  function loadKhatma() {
    try {
      const saved = JSON.parse(localStorage.getItem(KHATMA_KEY) || 'null');
      if (saved && saved.days) return saved;
    } catch {}
    return { days: 30, pagesDone: 0 };
  }

  function saveKhatma(k) {
    localStorage.setItem(KHATMA_KEY, JSON.stringify(k));
  }

  function renderKhatma() {
    const k = loadKhatma();
    const daily = Math.ceil(604 / k.days);
    const perPrayer = Math.max(1, Math.ceil(daily / 5));
    const remainingPages = Math.max(0, 604 - k.pagesDone);
    const daysLeft = remainingPages === 0 ? 0 : Math.ceil(remainingPages / daily);
    const pct = Math.min(100, Math.round((k.pagesDone / 604) * 100));

    document.getElementById('khatmaCustomDays').value = String(k.days);
    document.getElementById('khatmaDailyPages').textContent = String(daily);
    document.getElementById('khatmaPerPrayer').textContent = String(perPrayer);
    document.getElementById('khatmaPagesDone').textContent = `${k.pagesDone} / 604`;
    document.getElementById('khatmaDaysLeft').textContent = String(daysLeft);
    document.getElementById('khatmaProgressFill').style.width = `${pct}%`;

    container.querySelectorAll('.khatma-preset-btn').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.days) === k.days);
    });
  }

  container.querySelectorAll('.khatma-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = loadKhatma();
      k.days = Number(btn.dataset.days) || 30;
      saveKhatma(k);
      renderKhatma();
    });
  });

  document.getElementById('khatmaApplyDaysBtn').addEventListener('click', () => {
    const val = Math.max(1, Math.min(365, Number(document.getElementById('khatmaCustomDays').value) || 30));
    const k = loadKhatma();
    k.days = val;
    saveKhatma(k);
    renderKhatma();
    toast(`تم ضبط خطة الختمة على ${val} يوماً`);
  });

  document.getElementById('khatmaCompleteWirdBtn').addEventListener('click', () => {
    const k = loadKhatma();
    const daily = Math.ceil(604 / k.days);
    const added = Math.min(daily, 604 - k.pagesDone);
    k.pagesDone = Math.min(604, k.pagesDone + daily);
    saveKhatma(k);
    if (added > 0) recordPageRead(added);
    renderKhatma();
    if (k.pagesDone >= 604) {
      toast('🎉 مبارك! أتممت ختمة القرآن الكريم كاملة، تقبّل اللَّه منك!');
    } else {
      toast(`أحسنت! تم تسجيل إتمام ورد اليوم (${daily} صفحة) 🌟`);
    }
  });

  document.getElementById('khatmaOpenCurrentPageBtn').addEventListener('click', () => {
    const k = loadKhatma();
    const targetPage = Math.min(604, Math.max(1, k.pagesDone + 1));
    container.querySelector('[data-qtab="reader"]').click();
    fetchPage(targetPage);
  });

  document.getElementById('khatmaResetBtn').addEventListener('click', () => {
    const k = loadKhatma();
    k.pagesDone = 0;
    saveKhatma(k);
    renderKhatma();
    toast('تم تصفير الختمة لبدء ختمة جديدة');
  });

  // إحصاءات القراءة الشهرية
  function renderMonthlyStats() {
    const s = loadStats();
    const estHasanat = (s.pagesThisMonth || 0) * 520 * 10; // متوسط ~520 حرف في الصفحة × 10 حسنات
    document.getElementById('statPagesToday').textContent = String(s.pagesToday || 0);
    document.getElementById('statPagesMonth').textContent = String(s.pagesThisMonth || 0);
    document.getElementById('statEstHasanat').textContent = estHasanat.toLocaleString('ar-EG');
    document.getElementById('statStreakDays').textContent = `${s.streakDays || 0} يوم`;
    document.getElementById('statAyahsListened').textContent = String(s.ayahsListened || 0);
  }

  // التهيئة الأولية
  loadSurahs().then(() => {
    renderResumeBanner();
    fetchSurah(1);
  });
  loadReciters();
  renderKhatma();
  renderMonthlyStats();
})();
