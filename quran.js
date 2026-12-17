/* ================================================================
   قسم المصحف الشريف التفاعلي وخطط الختمة المتكامل — quran.js
   تطوير المرحلة الأولى: مصحف المدينة (604 صفحات) + البحث + العلامات
   والملاحظات + نطق الكلمات + نظام الختمة المتكامل + شهادة الإتمام
   ================================================================ */
(function () {
  const container = document.getElementById('view-quran');
  if (!container) return;

  const SURAHS_CACHE_KEY = 'kon_quran_surahs_v1';
  const BOOKMARK_KEY = 'kon_quran_bookmark_v1';
  const MULTI_BM_KEY = 'kon_quran_multi_bm_v1';
  const FAVS_KEY = 'kon_quran_favs_v1';
  const NOTES_KEY = 'kon_quran_notes_v1';
  const KHATMA_KEY = 'kon_quran_khatma_v2';
  const KHATMA_HISTORY_KEY = 'kon_quran_khatma_hist_v1';
  const STATS_KEY = 'kon_quran_stats_v1';

  // بداية صفحات الأجزاء الثلاثين وفق مصحف المدينة (604 صفحات)
  const JUZ_START_PAGES = [
    1, 22, 42, 62, 82, 102, 121, 142, 162, 182,
    201, 222, 242, 262, 282, 302, 322, 342, 362, 382,
    402, 422, 442, 462, 482, 502, 522, 542, 562, 582
  ];

  const CURATED_RECITERS = [
    { identifier: 'ar.alafasy', name: 'مشاري راشد العفاسي' },
    { identifier: 'ar.husary', name: 'محمود خليل الحصري' },
    { identifier: 'ar.minshawi', name: 'محمد صديق المنشاوي' },
    { identifier: 'ar.abdulbasitmurattal', name: 'عبد الباسط عبد الصمد' },
    { identifier: 'ar.abdurrahmaansudais', name: 'عبد الرحمن السديس' },
    { identifier: 'ar.saoodshuraym', name: 'سعود الشريم' },
    { identifier: 'ar.mahermuaiqly', name: 'ماهر المعيقلي' },
    { identifier: 'ar.yasseraldossari', name: 'ياسر الدوسري' }
  ];

  let surahs = [];
  let currentPage = 1;
  let currentAyahs = [];
  let selectedIdx = -1;
  let selectedWord = '';
  let currentReciter = 'ar.alafasy';
  let currentTafsirEdition = 'ar.muyassar';
  let fontSizeRem = 1.68;
  let lineHeightVal = 2.25;
  let isPaperMode = false;
  let wordLearnMode = false;
  let isPlayingContinuous = false;
  let playingIdx = -1;
  const EVERYAYAH_FOLDERS = {
    'ar.alafasy': 'Alafasy_128kbps',
    'ar.husary': 'Husary_128kbps',
    'ar.minshawi': 'Minshawy_Murattal_128kbps',
    'ar.abdulbasitmurattal': 'Abdul_Basit_Murattal_192kbps',
    'ar.abdurrahmaansudais': 'Abdurrahmaan_As-Sudais_192kbps',
    'ar.saoodshuraym': 'Saood_ash-Shuraym_128kbps',
    'ar.mahermuaiqly': 'Maher_AlMuaiqly_128kbps',
    'ar.yasseraldossari': 'Yasser_Ad-Dussary_128kbps'
  };

  function getEveryAyahUrl(reciterId, surahNum, ayahNum) {
    const folder = EVERYAYAH_FOLDERS[reciterId] || 'Alafasy_128kbps';
    const s = String(surahNum || 1).padStart(3, '0');
    const a = String(ayahNum || 1).padStart(3, '0');
    return `https://everyayah.com/data/${folder}/${s}${a}.mp3`;
  }

  const audioEl = new Audio();

  function toast(msg) {
    if (window.KonApp && typeof window.KonApp.showToast === 'function') {
      window.KonApp.showToast(msg);
    }
  }

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function monthKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }

  function readJson(key, fallback) {
    try {
      const val = JSON.parse(localStorage.getItem(key) || 'null');
      return val === null ? fallback : val;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  function loadStats() {
    const raw = readJson(STATS_KEY, {});
    const mk = monthKey();
    if (!raw[mk]) raw[mk] = { pages: 0, ayahsListened: 0, days: {} };
    return raw;
  }

  function recordPageRead(count = 1) {
    const stats = loadStats();
    const mk = monthKey();
    const tk = todayStr();
    stats[mk].pages = (stats[mk].pages || 0) + count;
    stats[mk].days[tk] = (stats[mk].days[tk] || 0) + count;
    writeJson(STATS_KEY, stats);
    renderStats();
  }

  function recordAyahListened() {
    const stats = loadStats();
    const mk = monthKey();
    stats[mk].ayahsListened = (stats[mk].ayahsListened || 0) + 1;
    writeJson(STATS_KEY, stats);
  }

  function buildUI() {
    container.innerHTML = `
      <div class="quran-wrap">
        <div class="quran-hero">
          <div>
            <h2>📖 المصحف الشريف التفاعلي وخطط الختمة</h2>
            <p>مصحف المدينة (604 صفحات) مع نطق الكلمات، التفاسير الموثوقة، البحث، العلامات والملاحظات، ورفيق الختمة الذكي.</p>
          </div>
          <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
            <button type="button" class="quran-btn" id="qPaperModeBtn">📜 وضع الورق</button>
            <button type="button" class="quran-btn" id="qWordModeBtn">🔤 تعلم كلمة بكلمة</button>
          </div>
        </div>

        <div class="quran-tabs" role="tablist">
          <button type="button" class="quran-tab-btn active" data-qtab="reader">📖 المصحف التفاعلي</button>
          <button type="button" class="quran-tab-btn" data-qtab="khatma">📅 خطط الختمة</button>
          <button type="button" class="quran-tab-btn" data-qtab="saved">📌 علاماتي وملاحظاتي</button>
          <button type="button" class="quran-tab-btn" data-qtab="stats">📊 الإحصائيات</button>
        </div>

        <!-- 1. المصحف التفاعلي -->
        <section class="quran-panel" id="qpanel-reader">
          <div id="qResumeBar" class="quran-resume-bar" hidden></div>

          <!-- شريط البحث القرآني -->
          <div class="quran-search-bar">
            <input type="text" id="qSearchInput" class="quran-input" placeholder="🔍 ابحث بكلمة أو جزء من آية (مثال: الرحمة، الصبر، آية الكرسي)..." />
            <button type="button" id="qSearchBtn" class="quran-btn quran-btn-primary">بحث</button>
          </div>
          <div id="qSearchResults" class="quran-search-results" hidden></div>

          <!-- شريط الانتقال السريع وأدوات القراءة -->
          <div class="quran-toolbar">
            <div class="quran-tool-group">
              <select id="qSurahJump" class="quran-select" aria-label="اختر السورة"></select>
              <select id="qJuzJump" class="quran-select" aria-label="اختر الجزء">
                ${JUZ_START_PAGES.map((_, i) => `<option value="${i + 1}">الجزء ${i + 1}</option>`).join('')}
              </select>
              <input type="number" id="qPageInput" class="quran-input" min="1" max="604" value="1" style="width:74px;" aria-label="رقم الصفحة" />
              <button type="button" id="qGoPageBtn" class="quran-btn">انتقال</button>
            </div>
            <div class="quran-tool-group" style="margin-inline-start:auto;">
              <select id="qReciterSelect" class="quran-select" aria-label="اختر القارئ">
                ${CURATED_RECITERS.map((r) => `<option value="${r.identifier}">${r.name}</option>`).join('')}
              </select>
              <button type="button" id="qPlayPageBtn" class="quran-btn quran-btn-primary">▶️ تلاوة الصفحة</button>
              <button type="button" id="qFontMinusBtn" class="quran-btn" title="تصغير الخط">A-</button>
              <button type="button" id="qFontPlusBtn" class="quran-btn" title="تكبير الخط">A+</button>
              <button type="button" id="qLineToggleBtn" class="quran-btn" title="تباعد السطور">↕ تباعد</button>
            </div>
          </div>

          <div class="quran-reader-grid">
            <!-- صفحة المصحف -->
            <div class="mushaf-card" id="mushafCard">
              <div class="mushaf-meta-bar">
                <span id="mushafMetaSurah">سورة الفاتحة</span>
                <span id="mushafMetaJuz">الجزء 1</span>
                <span id="mushafMetaPage">صفحة 1 من 604</span>
              </div>
              <div id="mushafBody" class="mushaf-text" style="font-size:${fontSizeRem}rem; line-height:${lineHeightVal};">جاري تحميل الصفحة...</div>

              <!-- قائمة إجراءات الآية المحددة -->
              <div id="ayahActionBar" class="ayah-action-bar" hidden></div>

              <div class="mushaf-page-nav">
                <button type="button" id="qPrevPageBtn" class="quran-btn">→ الصفحة السابقة</button>
                <span id="qBottomPageLabel" style="font-size:0.85rem; font-weight:700; color:var(--accent);">1 / 604</span>
                <button type="button" id="qNextPageBtn" class="quran-btn quran-btn-primary">الصفحة التالية ←</button>
              </div>
            </div>

            <!-- لوحة التفسير ونطق الكلمة -->
            <aside class="quran-side-panel" id="qSidePanel">
              <div class="qside-box">
                <h4>🔊 نطق الكلمة القرآنية</h4>
                <div class="qside-word-big" id="qSelectedWordBig">اضغط على أي كلمة</div>
                <p id="qWordHint" style="margin:0 0 0.5rem; font-size:0.82rem; color:var(--text-muted); text-align:center;">
                  اضغط على أي كلمة في المصحف لسماع نطقها بالتشكيل، أو اضغط على رقم الآية ﴿١﴾ لعرض قائمة الخيارات.
                </p>
                <div style="display:flex; gap:0.4rem; justify-content:center;">
                  <button type="button" id="qSpeakWordBtn" class="quran-btn quran-btn-primary" disabled>🔊 انطق الكلمة</button>
                  <button type="button" id="qPlaySelectedAyahBtn" class="quran-btn" disabled>▶️ الآية كاملة</button>
                </div>
              </div>

              <div class="qside-box">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem; margin-bottom:0.45rem;">
                  <h4 style="margin:0;">📘 التفسير والترجمة</h4>
                  <select id="qTafsirSource" class="quran-select" style="font-size:0.78rem; padding:0.25rem 0.45rem;">
                    <option value="ar.muyassar">التفسير الميسر</option>
                    <option value="ar.jalalayn">تفسير الجلالين</option>
                    <option value="en.sahih">الترجمة الإنجليزية</option>
                  </select>
                </div>
                <div id="qTafsirText" class="qside-tafsir-text">اختر آية من المصحف لعرض التفسير الموثوق أو الترجمة هنا.</div>
              </div>
            </aside>
          </div>
        </section>

        <!-- 2. خطط الختمة المتكاملة -->
        <section class="quran-panel" id="qpanel-khatma" hidden>
          <div class="khatma-presets" id="khatmaPresets">
            <button type="button" class="khatma-preset-btn" data-days="7"><strong>7 أيام</strong><span>~86 صفحة/يوم</span></button>
            <button type="button" class="khatma-preset-btn" data-days="15"><strong>15 يوماً</strong><span>~40 صفحة/يوم</span></button>
            <button type="button" class="khatma-preset-btn active" data-days="30"><strong>30 يوماً</strong><span>~20 صفحة/يوم</span></button>
            <button type="button" class="khatma-preset-btn" data-days="60"><strong>60 يوماً</strong><span>~10 صفحات/يوم</span></button>
            <button type="button" class="khatma-preset-btn" data-days="custom"><strong>مخصصة</strong><span>حدد المدة</span></button>
          </div>

          <div class="khatma-card" id="khatmaActiveCard"></div>

          <div class="khatma-card">
            <h3 style="margin:0 0 0.75rem; font-size:1.05rem;">⚙️ إنشاء أو تعديل خطة الختمة</h3>
            <div class="khatma-form-grid">
              <label class="khatma-form-field">
                مدة الختمة (أيام)
                <input type="number" id="kDaysInput" class="quran-input" min="1" max="365" value="30" />
              </label>
              <label class="khatma-form-field">
                تاريخ البداية
                <input type="date" id="kStartInput" class="quran-input" />
              </label>
              <label class="khatma-form-field">
                تذكير يومي (اختياري)
                <input type="time" id="kRemindInput" class="quran-input" value="20:00" />
              </label>
            </div>
            <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
              <button type="button" id="kSavePlanBtn" class="quran-btn quran-btn-primary">💾 حفظ الخطة والبدء</button>
              <button type="button" id="kResetPlanBtn" class="quran-btn">🔄 بدء ختمة جديدة من ص 1</button>
            </div>
          </div>

          <div class="khatma-card" id="khatmaHistoryCard">
            <h3 style="margin:0 0 0.65rem; font-size:1.05rem;">🏆 سجل الختمات السابقة</h3>
            <div id="khatmaHistoryList" style="font-size:0.88rem; color:var(--text-muted);">لا توجد ختمات مكتملة بعد — ابدأ الآن وسيُسجّل إنجازك هنا!</div>
          </div>
        </section>

        <!-- 3. العلامات والملاحظات والمفضلة -->
        <section class="quran-panel" id="qpanel-saved" hidden>
          <div class="khatma-card">
            <h3 style="margin:0 0 0.65rem; font-size:1.05rem;">🔖 العلامات المرجعية المتعددة</h3>
            <div id="qMultiBmList" class="quran-saved-list"></div>
          </div>
          <div class="khatma-card">
            <h3 style="margin:0 0 0.65rem; font-size:1.05rem;">⭐ الآيات المفضلة</h3>
            <div id="qFavsList" class="quran-saved-list"></div>
          </div>
          <div class="khatma-card">
            <h3 style="margin:0 0 0.65rem; font-size:1.05rem;">📝 ملاحظاتي بجوار الآيات</h3>
            <div id="qNotesList" class="quran-saved-list"></div>
          </div>
        </section>

        <!-- 4. الإحصائيات التشجيعية -->
        <section class="quran-panel" id="qpanel-stats" hidden>
          <div class="khatma-card">
            <h3 style="margin:0 0 0.7rem; font-size:1.1rem;">📊 إحصائيات القراءة لهذا الشهر</h3>
            <div id="qStatsSummary" class="khatma-stats-row"></div>
            <p style="font-size:0.86rem; color:var(--text-muted); margin:0.5rem 0 0;">
              🌿 تذكّر: كل صفحة تقرأها تُكتب لك حسنات مضاعفة، فلا تحبط إن فاتك يوم — واصل بخطى هادئة ومستمرة.
            </p>
          </div>
        </section>
      </div>
    `;
  }

  buildUI();

  // التبويبات
  container.querySelectorAll('.quran-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.quran-tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.qtab;
      container.querySelectorAll('.quran-panel').forEach((p) => {
        p.hidden = p.id !== `qpanel-${target}`;
      });
      if (target === 'saved') renderSavedLists();
      if (target === 'khatma') renderKhatma();
      if (target === 'stats') renderStats();
    });
  });

  async function loadSurahs() {
    const cached = readJson(SURAHS_CACHE_KEY, null);
    if (cached && cached.length === 114) {
      surahs = cached;
      populateSurahJump();
      return;
    }
    try {
      const res = await fetch('https://api.alquran.cloud/v1/surah');
      const json = await res.json();
      if (json.code === 200 && Array.isArray(json.data)) {
        surahs = json.data;
        writeJson(SURAHS_CACHE_KEY, surahs);
        populateSurahJump();
      }
    } catch {}
  }

  function populateSurahJump() {
    const sel = document.getElementById('qSurahJump');
    sel.innerHTML = surahs.map((s) => `<option value="${s.number}">${s.number}. ${s.name}</option>`).join('');
  }

  async function fetchPage(pageNum, highlightAyahNum = null) {
    stopAudio();
    const p = Math.min(604, Math.max(1, parseInt(pageNum, 10) || 1));
    currentPage = p;
    document.getElementById('qPageInput').value = p;
    document.getElementById('qBottomPageLabel').textContent = `${p} / 604`;
    document.getElementById('mushafMetaPage').textContent = `صفحة ${p} من 604`;
    document.getElementById('ayahActionBar').hidden = true;
    selectedIdx = -1;

    const body = document.getElementById('mushafBody');
    body.innerHTML = 'جاري تحميل صفحة مصحف المدينة...';

    try {
      const res = await fetch(`https://api.alquran.cloud/v1/page/${p}/quran-uthmani`);
      const json = await res.json();
      if (json.code !== 200 || !json.data || !Array.isArray(json.data.ayahs)) throw new Error('bad');
      currentAyahs = json.data.ayahs;

      const first = currentAyahs[0];
      if (first) {
        document.getElementById('mushafMetaSurah').textContent = first.surah.name;
        document.getElementById('mushafMetaJuz').textContent = `الجزء ${first.juz}`;
        const sSel = document.getElementById('qSurahJump');
        if (sSel && first.surah) sSel.value = String(first.surah.number);
        const jSel = document.getElementById('qJuzJump');
        if (jSel && first.juz) jSel.value = String(first.juz);
      }

      // حفظ آخر موضع قراءة تلقائياً
      writeJson(BOOKMARK_KEY, {
        page: p,
        surahName: first ? first.surah.name : '',
        date: todayStr()
      });
      renderResumeBar();
      renderPageAyahs();

      if (highlightAyahNum) {
        const idx = currentAyahs.findIndex((a) => a.number === highlightAyahNum || a.numberInSurah === highlightAyahNum);
        if (idx >= 0) selectAyah(idx);
      }
    } catch {
      body.innerHTML = '<p style="text-align:center; color:var(--text-muted);">تعذر تحميل الصفحة حالياً — تأكد من الاتصال بالإنترنت.</p>';
    }
  }

  function renderPageAyahs() {
    const body = document.getElementById('mushafBody');
    const bms = readJson(MULTI_BM_KEY, []);
    const bmSet = new Set(bms.map((b) => b.number));

    let html = '';
    let lastSurahNum = -1;
    currentAyahs.forEach((ayah, idx) => {
      if (ayah.surah.number !== lastSurahNum) {
        if (ayah.numberInSurah === 1) {
          html += `<div class="mushaf-surah-header">${ayah.surah.name}</div>`;
          if (ayah.surah.number !== 1 && ayah.surah.number !== 9) {
            html += `<div class="mushaf-basmala">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`;
          }
        }
        lastSurahNum = ayah.surah.number;
      }

      let cleanText = ayah.text;
      if (ayah.numberInSurah === 1 && ayah.surah.number !== 1) {
        cleanText = cleanText.replace(/^بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*/, '');
      }

      const words = cleanText.split(/\s+/).filter(Boolean);
      const wordSpans = words.map((w) => `<span class="ayah-word" data-aidx="${idx}" data-word="${w.replace(/"/g, '&quot;')}">${w}</span>`).join(' ');
      const isBm = bmSet.has(ayah.number);
      const cls = [
        'mushaf-ayah-span',
        idx === selectedIdx ? 'ayah-active' : '',
        idx === playingIdx ? 'ayah-playing' : ''
      ].filter(Boolean).join(' ');

      html += `<span class="${cls}" id="qayah-${idx}">${wordSpans} <span class="ayah-marker ${isBm ? 'is-bookmarked' : ''}" data-marker-idx="${idx}" title="اضغط لخيارات الآية">﴿${ayah.numberInSurah}﴾</span></span> `;
    });

    body.innerHTML = html;

    body.querySelectorAll('.ayah-word').forEach((wEl) => {
      wEl.addEventListener('click', () => {
        const idx = Number(wEl.dataset.aidx);
        const word = wEl.dataset.word;
        body.querySelectorAll('.ayah-word.word-selected').forEach((el) => el.classList.remove('word-selected'));
        wEl.classList.add('word-selected');
        selectedWord = word;
        document.getElementById('qSelectedWordBig').textContent = word;
        document.getElementById('qSpeakWordBtn').disabled = false;
        speakWord(word, idx);
        if (!wordLearnMode) {
          selectAyah(idx);
        } else {
          selectedIdx = idx;
          document.getElementById('qPlaySelectedAyahBtn').disabled = false;
        }
      });
    });

    body.querySelectorAll('[data-marker-idx]').forEach((mEl) => {
      mEl.addEventListener('click', () => {
        selectAyah(Number(mEl.dataset.markerIdx));
      });
    });
  }

  function speakWord(word, ayahIdx = -1) {
    const targetIdx = ayahIdx >= 0 ? ayahIdx : selectedIdx;
    const ayah = targetIdx >= 0 ? currentAyahs[targetIdx] : null;
    if (ayah) {
      // تشغيل تلاوة القارئ المختار للآية نفسها لضمان نفس صوت التلاوة القرآنية
      playSingleAyah(targetIdx);
      return;
    }
    if (!('speechSynthesis' in window) || !word) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(word);
      u.lang = 'ar-SA';
      u.rate = 0.85;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  async function selectAyah(idx) {
    const ayah = currentAyahs[idx];
    if (!ayah) return;
    selectedIdx = idx;
    container.querySelectorAll('.mushaf-ayah-span').forEach((el) => el.classList.remove('ayah-active'));
    const curSpan = document.getElementById(`qayah-${idx}`);
    if (curSpan) curSpan.classList.add('ayah-active');

    document.getElementById('qPlaySelectedAyahBtn').disabled = false;
    loadTafsirForAyah(ayah);

    // شريط إجراءات الآية
    const favs = readJson(FAVS_KEY, []);
    const isFav = favs.some((f) => f.number === ayah.number);
    const bar = document.getElementById('ayahActionBar');
    bar.hidden = false;
    bar.innerHTML = `
      <span style="font-size:0.82rem; font-weight:700; color:var(--accent);">${ayah.surah.name} • آية ${ayah.numberInSurah}</span>
      <button type="button" class="quran-btn" id="actListenAyah">🔊 استماع</button>
      <button type="button" class="quran-btn" id="actCopyAyah">📋 نسخ</button>
      <button type="button" class="quran-btn" id="actShareAyah">🔗 مشاركة</button>
      <button type="button" class="quran-btn" id="actFavAyah">${isFav ? '⭐ بالمفضلة' : '☆ مفضلة'}</button>
      <button type="button" class="quran-btn" id="actBmAyah">🔖 علامة</button>
      <button type="button" class="quran-btn" id="actNoteAyah">📝 ملاحظة</button>
    `;

    document.getElementById('actListenAyah').onclick = () => playSingleAyah(idx);
    document.getElementById('actCopyAyah').onclick = () => {
      const text = `${ayah.text} ﴿${ayah.surah.name} : ${ayah.numberInSurah}﴾`;
      navigator.clipboard.writeText(text).then(() => toast('تم نسخ الآية ✓')).catch(() => toast('تعذر النسخ'));
    };
    document.getElementById('actShareAyah').onclick = () => {
      const text = `${ayah.text} ﴿${ayah.surah.name} : ${ayah.numberInSurah}﴾`;
      if (navigator.share) {
        navigator.share({ text }).catch(() => {});
      } else {
        navigator.clipboard.writeText(text).then(() => toast('تم نسخ الآية للمشاركة ✓'));
      }
    };
    document.getElementById('actFavAyah').onclick = () => {
      const list = readJson(FAVS_KEY, []);
      const i = list.findIndex((f) => f.number === ayah.number);
      if (i >= 0) { list.splice(i, 1); toast('تمت الإزالة من المفضلة'); }
      else {
        list.unshift({ number: ayah.number, surahName: ayah.surah.name, numberInSurah: ayah.numberInSurah, page: currentPage, text: ayah.text });
        toast('تمت إضافة الآية للمفضلة ⭐');
      }
      writeJson(FAVS_KEY, list);
      selectAyah(idx);
    };
    document.getElementById('actBmAyah').onclick = () => {
      const list = readJson(MULTI_BM_KEY, []);
      const i = list.findIndex((b) => b.number === ayah.number);
      if (i >= 0) { list.splice(i, 1); toast('تم حذف العلامة المرجعية'); }
      else {
        list.unshift({ number: ayah.number, surahName: ayah.surah.name, numberInSurah: ayah.numberInSurah, page: currentPage, date: todayStr() });
        toast('تم حفظ العلامة المرجعية 🔖');
      }
      writeJson(MULTI_BM_KEY, list);
      renderPageAyahs();
    };
    document.getElementById('actNoteAyah').onclick = () => {
      const notes = readJson(NOTES_KEY, []);
      const existing = notes.find((n) => n.number === ayah.number);
      const val = prompt(`اكتب ملاحظتك لآية ${ayah.numberInSurah} من ${ayah.surah.name}:`, existing ? existing.note : '');
      if (val === null) return;
      const trimmed = val.trim();
      const filtered = notes.filter((n) => n.number !== ayah.number);
      if (trimmed) {
        filtered.unshift({ number: ayah.number, surahName: ayah.surah.name, numberInSurah: ayah.numberInSurah, page: currentPage, note: trimmed, date: todayStr() });
        toast('تم حفظ الملاحظة 📝');
      }
      writeJson(NOTES_KEY, filtered);
    };
  }

  async function loadTafsirForAyah(ayah) {
    const box = document.getElementById('qTafsirText');
    box.textContent = 'جاري جلب التفسير...';
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/ayah/${ayah.number}/${currentTafsirEdition}`);
      const json = await res.json();
      if (json.code === 200 && json.data) {
        const label = currentTafsirEdition === 'ar.jalalayn' ? 'تفسير الجلالين' : (currentTafsirEdition === 'en.sahih' ? 'Sahih International' : 'التفسير الميسر');
        box.innerHTML = `<div style="font-size:0.78rem; color:var(--accent); font-weight:700; margin-bottom:0.3rem;">المصدر: ${label}</div>${json.data.text}`;
      } else throw new Error('err');
    } catch {
      box.textContent = 'تعذر جلب التفسير حالياً.';
    }
  }

  function playSingleAyah(idx) {
    const ayah = currentAyahs[idx];
    if (!ayah) return;
    stopAudio();
    playingIdx = idx;
    renderPageAyahs();
    const sNum = (ayah.surah && ayah.surah.number) ? ayah.surah.number : 1;
    const aNum = ayah.numberInSurah || 1;
    const primaryUrl = getEveryAyahUrl(currentReciter, sNum, aNum);
    const fallbackUrl = `https://cdn.islamic.network/quran/audio/128/${currentReciter}/${ayah.number}.mp3`;

    let triedFallback = false;
    audioEl.src = primaryUrl;
    audioEl.play().then(() => recordAyahListened()).catch(() => {
      if (!triedFallback) {
        triedFallback = true;
        audioEl.src = fallbackUrl;
        audioEl.play().then(() => recordAyahListened()).catch(() => {
          if (isPlayingContinuous && idx + 1 < currentAyahs.length) {
            playSingleAyah(idx + 1);
          } else {
            stopAudio();
          }
        });
      }
    });
    audioEl.onerror = () => {
      if (!triedFallback) {
        triedFallback = true;
        audioEl.src = fallbackUrl;
        audioEl.play().catch(() => {});
      }
    };
    audioEl.onended = () => {
      if (isPlayingContinuous && idx + 1 < currentAyahs.length) {
        playSingleAyah(idx + 1);
      } else {
        stopAudio();
      }
    };
  }

  function stopAudio() {
    isPlayingContinuous = false;
    playingIdx = -1;
    try { audioEl.pause(); audioEl.currentTime = 0; } catch {}
    const btn = document.getElementById('qPlayPageBtn');
    if (btn) btn.textContent = '▶️ تلاوة الصفحة';
    container.querySelectorAll('.mushaf-ayah-span.ayah-playing').forEach((el) => el.classList.remove('ayah-playing'));
  }

  function renderResumeBar() {
    const bm = readJson(BOOKMARK_KEY, null);
    const bar = document.getElementById('qResumeBar');
    if (!bm || !bm.page) { bar.hidden = true; return; }
    bar.hidden = false;
    bar.innerHTML = `<span>📍 آخر موضع قراءة محفوظ تلقائياً: <strong>صفحة ${bm.page}</strong> ${bm.surahName ? `(${bm.surahName})` : ''}</span>
      <button type="button" class="quran-btn quran-btn-primary" id="qResumeJumpBtn">تابع القراءة</button>`;
    document.getElementById('qResumeJumpBtn').onclick = () => fetchPage(bm.page);
  }

  // البحث القرآني
  async function runQuranSearch() {
    const q = document.getElementById('qSearchInput').value.trim();
    const box = document.getElementById('qSearchResults');
    if (!q) { box.hidden = true; return; }
    box.hidden = false;
    box.innerHTML = '<div style="font-size:0.86rem; color:var(--text-muted);">جاري البحث في القرآن الكريم...</div>';
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/search/${encodeURIComponent(q)}/all/quran-simple-clean`);
      const json = await res.json();
      const matches = (json.data && json.data.matches) || [];
      if (!matches.length) {
        box.innerHTML = '<div style="font-size:0.86rem; color:var(--text-muted);">لم يتم العثور على نتائج مطابقة.</div>';
        return;
      }
      box.innerHTML = `<div style="font-size:0.8rem; color:var(--accent); font-weight:700;">تم العثور على ${matches.length} نتيجة (يُعرض أول 12)</div>` +
        matches.slice(0, 12).map((m) => `
          <button type="button" class="quran-search-item" data-snum="${m.surah.number}" data-aynum="${m.number}">
            <div style="font-size:0.78rem; color:var(--accent); font-weight:700;">${m.surah.name} • آية ${m.numberInSurah}</div>
            <div style="font-family:'Amiri',serif; font-size:1.05rem;">${m.text}</div>
          </button>
        `).join('');

      box.querySelectorAll('.quran-search-item').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const ayGlobal = Number(btn.dataset.aynum);
          try {
            const r = await fetch(`https://api.alquran.cloud/v1/ayah/${ayGlobal}/quran-uthmani`);
            const j = await r.json();
            if (j.code === 200 && j.data) {
              box.hidden = true;
              fetchPage(j.data.page, ayGlobal);
            }
          } catch {}
        });
      });
    } catch {
      box.innerHTML = '<div style="font-size:0.86rem; color:var(--text-muted);">تعذر البحث حالياً.</div>';
    }
  }

  // نظام خطط الختمة المتكامل
  function loadKhatma() {
    const def = { days: 30, startDate: todayStr(), currentPage: 0, remindTime: '20:00' };
    return { ...def, ...readJson(KHATMA_KEY, {}) };
  }

  function saveKhatma(k) {
    writeJson(KHATMA_KEY, k);
    renderKhatma();
  }

  function renderKhatma() {
    const k = loadKhatma();
    const total = 604;
    const pct = Math.min(100, Math.round((k.currentPage / total) * 100));
    const dailyTarget = Math.max(1, Math.ceil(total / Math.max(1, k.days)));

    // حساب الأيام المنقضية والمتوقعة
    const startMs = new Date(k.startDate + 'T00:00:00').getTime();
    const nowMs = new Date(todayStr() + 'T00:00:00').getTime();
    const daysElapsed = Math.max(1, Math.floor((nowMs - startMs) / 86400000) + 1);
    const daysRemaining = Math.max(1, k.days - daysElapsed + 1);
    const pagesRemaining = Math.max(0, total - k.currentPage);
    const catchUpDaily = Math.max(1, Math.ceil(pagesRemaining / daysRemaining));
    const expectedPage = Math.min(total, daysElapsed * dailyTarget);
    const diff = k.currentPage - expectedPage;

    let companionMsg = '';
    if (k.currentPage >= total) {
      companionMsg = '🎉 مبارك عليك إتمام الختمة! يمكنك حفظ إنجازك في السجل وتحميل بطاقة الإتمام بالأسفل.';
    } else if (diff >= 0) {
      companionMsg = `💚 أحسنت! أنت متقدم على خطتك بمقدار ${diff} صفحة تقريباً. وردك اليومي الموصى به: ${dailyTarget} صفحة.`;
    } else {
      companionMsg = `🤝 رفيق الختمة: لتلحق بموعد انتهاء خطتك دون ضغط، اقرأ حوالي <strong>${catchUpDaily} صفحة يومياً</strong> خلال الـ ${daysRemaining} يوماً المتبقية.`;
    }

    const card = document.getElementById('khatmaActiveCard');
    card.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
        <h3 style="margin:0; font-size:1.1rem;">📅 خطتك الحالية: ختمة ${k.days} يوماً</h3>
        <span style="font-size:0.84rem; font-weight:700; color:var(--accent);">${pct}% مكتمل</span>
      </div>
      <div class="khatma-progress-track"><div class="khatma-progress-fill" style="width:${pct}%;"></div></div>
      <div class="khatma-stats-row">
        <div class="khatma-stat-box"><strong>${k.currentPage} / 604</strong><span>الصفحة الحالية</span></div>
        <div class="khatma-stat-box"><strong>${dailyTarget}</strong><span>الهدف اليومي الأساسي</span></div>
        <div class="khatma-stat-box"><strong>${pagesRemaining}</strong><span>صفحة متبقية</span></div>
        <div class="khatma-stat-box"><strong>${k.remindTime || '—'}</strong><span>موعد التذكير</span></div>
      </div>
      <div class="khatma-companion-tip">${companionMsg}</div>
      <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-top:0.75rem;">
        <button type="button" class="quran-btn quran-btn-primary" id="kPlus1Btn">+1 صفحة</button>
        <button type="button" class="quran-btn quran-btn-primary" id="kPlus5Btn">+5 صفحات</button>
        <button type="button" class="quran-btn" id="kDoneTodayBtn">✓ أتممت ورد اليوم (+${dailyTarget})</button>
        <button type="button" class="quran-btn" id="kOpenCurrentBtn">📖 افتح صفحتي</button>
        ${k.currentPage >= total ? '<button type="button" class="quran-btn quran-btn-primary" id="kCertBtn">🏆 تحميل شهادة الإتمام</button>' : ''}
      </div>
    `;

    const addPages = (n) => {
      const prev = k.currentPage;
      k.currentPage = Math.min(604, k.currentPage + n);
      recordPageRead(k.currentPage - prev);
      if (k.currentPage >= 604 && prev < 604) {
        const hist = readJson(KHATMA_HISTORY_KEY, []);
        hist.unshift({ days: k.days, startDate: k.startDate, endDate: todayStr() });
        writeJson(KHATMA_HISTORY_KEY, hist);
        toast('🎉 مبارك! أتممت ختمة القرآن الكريم!');
      } else {
        toast(`تم تسجيل قراءة ${k.currentPage - prev} صفحة ✓`);
      }
      saveKhatma(k);
    };

    document.getElementById('kPlus1Btn').onclick = () => addPages(1);
    document.getElementById('kPlus5Btn').onclick = () => addPages(5);
    document.getElementById('kDoneTodayBtn').onclick = () => addPages(dailyTarget);
    document.getElementById('kOpenCurrentBtn').onclick = () => {
      container.querySelector('[data-qtab="reader"]').click();
      fetchPage(Math.max(1, k.currentPage));
    };
    const certBtn = document.getElementById('kCertBtn');
    if (certBtn) certBtn.onclick = () => downloadCertificate(k);

    document.getElementById('kDaysInput').value = k.days;
    document.getElementById('kStartInput').value = k.startDate;
    document.getElementById('kRemindInput').value = k.remindTime || '20:00';

    // سجل الختمات
    const hist = readJson(KHATMA_HISTORY_KEY, []);
    const histEl = document.getElementById('khatmaHistoryList');
    histEl.innerHTML = hist.length
      ? hist.map((h, i) => `<div style="padding:0.45rem 0; border-bottom:1px solid var(--border-color);">🏆 ختمة #${hist.length - i}: مدة <strong>${h.days} يوماً</strong> (من ${h.startDate} إلى ${h.endDate})</div>`).join('')
      : 'لا توجد ختمات مكتملة بعد — ابدأ الآن وسيُسجّل إنجازك هنا!';
  }

  function downloadCertificate(k) {
    const c = document.createElement('canvas');
    c.width = 1200;
    c.height = 850;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 1200, 850);
    g.addColorStop(0, '#0f192d');
    g.addColorStop(1, '#1c3054');
    x.fillStyle = g;
    x.fillRect(0, 0, 1200, 850);

    x.strokeStyle = '#e0b04b';
    x.lineWidth = 8;
    x.strokeRect(36, 36, 1128, 778);
    x.lineWidth = 2;
    x.strokeRect(52, 52, 1096, 746);

    x.textAlign = 'center';
    x.fillStyle = '#e0b04b';
    x.font = 'bold 48px Amiri, serif';
    x.fillText('﴿ بطاقة تهنئة بإتمام ختمة القرآن الكريم ﴾', 600, 175);

    x.fillStyle = '#f8fafc';
    x.font = '32px Cairo, sans-serif';
    x.fillText('نبارك لك هذا الإنجاز المبارك في تطبيق «كن مع اللَّه | ترَ اللَّه معك»', 600, 290);

    x.fillStyle = '#fde68a';
    x.font = 'bold 38px Cairo, sans-serif';
    x.fillText(`مدة الختمة: ${k.days} يوماً • تاريخ الإتمام: ${todayStr()}`, 600, 410);

    x.fillStyle = '#cbd5e1';
    x.font = '26px Amiri, serif';
    x.fillText('اللَّهُمَّ اجْعَلِ الْقُرْآنَ رَبِيعَ قُلُوبِنَا وَنُورَ صُدُورِنَا', 600, 535);

    x.fillStyle = '#94a3b8';
    x.font = '20px Cairo, sans-serif';
    x.fillText('بطاقة تحفيزية شخصية — وليست شهادة دينية رسمية', 600, 725);

    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = 'kon-ma-allah-khatma.png';
    a.click();
    toast('تم تحميل بطاقة إتمام الختمة 🏆');
  }

  function renderSavedLists() {
    const bms = readJson(MULTI_BM_KEY, []);
    document.getElementById('qMultiBmList').innerHTML = bms.length
      ? bms.map((b, i) => `
          <div class="quran-saved-card">
            <div class="qsc-meta"><span>${b.surahName} • آية ${b.numberInSurah} (ص ${b.page})</span><span>${b.date || ''}</span></div>
            <div style="display:flex; gap:0.4rem;">
              <button type="button" class="quran-btn quran-btn-primary" data-jump-page="${b.page}" data-jump-ay="${b.number}">افتح</button>
              <button type="button" class="quran-btn" data-del-bm="${i}">حذف</button>
            </div>
          </div>`).join('')
      : '<p style="color:var(--text-muted); margin:0;">لا توجد علامات مرجعية إضافية بعد.</p>';

    const favs = readJson(FAVS_KEY, []);
    document.getElementById('qFavsList').innerHTML = favs.length
      ? favs.map((f, i) => `
          <div class="quran-saved-card">
            <div class="qsc-meta"><span>${f.surahName} • آية ${f.numberInSurah} (ص ${f.page})</span></div>
            <div class="qsc-text">${f.text}</div>
            <div style="display:flex; gap:0.4rem;">
              <button type="button" class="quran-btn quran-btn-primary" data-jump-page="${f.page}" data-jump-ay="${f.number}">افتح</button>
              <button type="button" class="quran-btn" data-del-fav="${i}">حذف</button>
            </div>
          </div>`).join('')
      : '<p style="color:var(--text-muted); margin:0;">لا توجد آيات مفضلة بعد.</p>';

    const notes = readJson(NOTES_KEY, []);
    document.getElementById('qNotesList').innerHTML = notes.length
      ? notes.map((n, i) => `
          <div class="quran-saved-card">
            <div class="qsc-meta"><span>${n.surahName} • آية ${n.numberInSurah} (ص ${n.page})</span><span>${n.date || ''}</span></div>
            <div style="font-size:0.92rem; line-height:1.7;">${n.note}</div>
            <div style="display:flex; gap:0.4rem;">
              <button type="button" class="quran-btn quran-btn-primary" data-jump-page="${n.page}" data-jump-ay="${n.number}">افتح</button>
              <button type="button" class="quran-btn" data-del-note="${i}">حذف</button>
            </div>
          </div>`).join('')
      : '<p style="color:var(--text-muted); margin:0;">لا توجد ملاحظات مسجلة بعد.</p>';

    container.querySelectorAll('[data-jump-page]').forEach((b) => {
      b.onclick = () => {
        container.querySelector('[data-qtab="reader"]').click();
        fetchPage(Number(b.dataset.jumpPage), Number(b.dataset.jumpAy));
      };
    });
    container.querySelectorAll('[data-del-bm]').forEach((b) => {
      b.onclick = () => { bms.splice(Number(b.dataset.delBm), 1); writeJson(MULTI_BM_KEY, bms); renderSavedLists(); };
    });
    container.querySelectorAll('[data-del-fav]').forEach((b) => {
      b.onclick = () => { favs.splice(Number(b.dataset.delFav), 1); writeJson(FAVS_KEY, favs); renderSavedLists(); };
    });
    container.querySelectorAll('[data-del-note]').forEach((b) => {
      b.onclick = () => { notes.splice(Number(b.dataset.delNote), 1); writeJson(NOTES_KEY, notes); renderSavedLists(); };
    });
  }

  function renderStats() {
    const stats = loadStats();
    const cur = stats[monthKey()] || { pages: 0, ayahsListened: 0, days: {} };
    const hist = readJson(KHATMA_HISTORY_KEY, []);
    const activeDays = Object.keys(cur.days || {}).length;
    const avg = activeDays ? Math.round((cur.pages || 0) / activeDays) : 0;

    document.getElementById('qStatsSummary').innerHTML = `
      <div class="khatma-stat-box"><strong>${cur.pages || 0}</strong><span>صفحة مقروءة هذا الشهر</span></div>
      <div class="khatma-stat-box"><strong>${cur.ayahsListened || 0}</strong><span>آية مستمعة</span></div>
      <div class="khatma-stat-box"><strong>${avg}</strong><span>متوسط القراءة/يوم</span></div>
      <div class="khatma-stat-box"><strong>${hist.length}</strong><span>ختمات مكتملة</span></div>
    `;
  }

  // تقليب صفحات المصحف باللمس (السحب يميناً أو يساراً)
  let touchStartX = 0;
  let touchStartY = 0;
  const mushafCardEl = document.getElementById('mushafCard');
  if (mushafCardEl) {
    mushafCardEl.addEventListener('touchstart', (e) => {
      if (!e.touches || !e.touches.length) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });

    mushafCardEl.addEventListener('touchend', (e) => {
      if (!e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0 && currentPage < 604) {
          fetchPage(currentPage + 1);
        } else if (dx > 0 && currentPage > 1) {
          fetchPage(currentPage - 1);
        }
      }
    }, { passive: true });
  }

  // ربط أزرار التحكم
  document.getElementById('qPrevPageBtn').onclick = () => fetchPage(currentPage - 1);
  document.getElementById('qNextPageBtn').onclick = () => fetchPage(currentPage + 1);
  document.getElementById('qGoPageBtn').onclick = () => fetchPage(document.getElementById('qPageInput').value);
  document.getElementById('qJuzJump').onchange = (e) => fetchPage(JUZ_START_PAGES[Number(e.target.value) - 1] || 1);
  document.getElementById('qSurahJump').onchange = async (e) => {
    const num = Number(e.target.value) || 1;
    try {
      const r = await fetch(`https://api.alquran.cloud/v1/ayah/${num}:1/quran-uthmani`);
      const j = await r.json();
      if (j.code === 200 && j.data) fetchPage(j.data.page);
    } catch {}
  };
  document.getElementById('qReciterSelect').onchange = (e) => { currentReciter = e.target.value; };
  document.getElementById('qTafsirSource').onchange = (e) => {
    currentTafsirEdition = e.target.value;
    if (selectedIdx >= 0 && currentAyahs[selectedIdx]) loadTafsirForAyah(currentAyahs[selectedIdx]);
  };
  document.getElementById('qPlayPageBtn').onclick = () => {
    if (isPlayingContinuous) { stopAudio(); return; }
    if (!currentAyahs.length) return;
    isPlayingContinuous = true;
    document.getElementById('qPlayPageBtn').textContent = '⏹ إيقاف التلاوة';
    playSingleAyah(selectedIdx >= 0 ? selectedIdx : 0);
  };
  document.getElementById('qSpeakWordBtn').onclick = () => speakWord(selectedWord, selectedIdx);
  document.getElementById('qPlaySelectedAyahBtn').onclick = () => { if (selectedIdx >= 0) playSingleAyah(selectedIdx); };
  document.getElementById('qFontPlusBtn').onclick = () => {
    fontSizeRem = Math.min(2.6, fontSizeRem + 0.14);
    document.getElementById('mushafBody').style.fontSize = `${fontSizeRem}rem`;
  };
  document.getElementById('qFontMinusBtn').onclick = () => {
    fontSizeRem = Math.max(1.15, fontSizeRem - 0.14);
    document.getElementById('mushafBody').style.fontSize = `${fontSizeRem}rem`;
  };
  document.getElementById('qLineToggleBtn').onclick = () => {
    lineHeightVal = lineHeightVal === 2.25 ? 2.75 : (lineHeightVal === 2.75 ? 1.85 : 2.25);
    document.getElementById('mushafBody').style.lineHeight = String(lineHeightVal);
    toast('تم تغيير تباعد السطور ✓');
  };
  document.getElementById('qPaperModeBtn').onclick = (e) => {
    isPaperMode = !isPaperMode;
    document.getElementById('mushafCard').classList.toggle('paper-mode', isPaperMode);
    e.currentTarget.classList.toggle('active', isPaperMode);
  };
  document.getElementById('qWordModeBtn').onclick = (e) => {
    wordLearnMode = !wordLearnMode;
    e.currentTarget.classList.toggle('active', wordLearnMode);
    toast(wordLearnMode ? 'تم تفعيل وضع تعلم كلمة بكلمة 🔤' : 'تم العودة لوضع القراءة العادي');
  };
  document.getElementById('qSearchBtn').onclick = runQuranSearch;
  document.getElementById('qSearchInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') runQuranSearch(); });

  // أحداث خطة الختمة
  container.querySelectorAll('.khatma-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.khatma-preset-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (btn.dataset.days !== 'custom') {
        document.getElementById('kDaysInput').value = btn.dataset.days;
      } else {
        document.getElementById('kDaysInput').focus();
      }
    });
  });
  document.getElementById('kSavePlanBtn').onclick = () => {
    const k = loadKhatma();
    k.days = Math.max(1, parseInt(document.getElementById('kDaysInput').value, 10) || 30);
    k.startDate = document.getElementById('kStartInput').value || todayStr();
    k.remindTime = document.getElementById('kRemindInput').value || '20:00';
    saveKhatma(k);
    toast('تم حفظ خطة الختمة بنجاح ✓');
  };
  document.getElementById('kResetPlanBtn').onclick = () => {
    const k = loadKhatma();
    k.currentPage = 0;
    k.startDate = todayStr();
    saveKhatma(k);
    toast('تم بدء ختمة جديدة من الصفحة الأولى 🌿');
  };

  loadSurahs();
  renderResumeBar();
  renderKhatma();
  renderStats();
  fetchPage(readJson(BOOKMARK_KEY, { page: 1 }).page || 1);
})();