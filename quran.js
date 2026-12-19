/* ================================================================
   المصحف الشريف التفاعلي — quran.js
   1. يبدأ بقائمة السور الـ 114 (اسم السورة، مكية/مدنية، عدد الآيات، بحث)
   2. عند اختيار السورة يفتح المصحف كاملًا بحجم الشاشة مع السحب باللمس
      وإخفاء الأدوات أثناء القراءة وظهورها عند اللمس
   3. الضغط على أي كلمة يفتح مربعًا صغيرًا بزرين فقط: (نطقها / تفسيرها)
   4. الضغط على رقم الآية يفتح خيارات الآية (استماع، نسخ، حفظ، مشاركة)
   ================================================================ */
(function () {
  const container = document.getElementById('view-quran');
  if (!container) return;

  const BOOKMARK_KEY = 'kon_quran_bookmark_v1';
  const MULTI_BM_KEY = 'kon_quran_multi_bm_v1';
  const FAVS_KEY = 'kon_quran_favs_v1';
  const KHATMA_KEY = 'kon_quran_khatma_v2';
  const KHATMA_V3_KEY = 'kon_quran_khatmas_v3';
  const MUSHAF_TOTAL_PAGES = 604;
  const NIGHT_KEY = 'kon_quran_night_v1';

  const FALLBACK_SURAHS = [
    { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', englishName: 'Al-Fatihah', numberOfAyahs: 7, revelationType: 'Meccan' },
    { number: 2, name: 'سُورَةُ البَقَرَةِ', englishName: 'Al-Baqarah', numberOfAyahs: 286, revelationType: 'Medinan' },
    { number: 3, name: 'سُورَةُ آلِ عِمْرَانَ', englishName: 'Ali Imran', numberOfAyahs: 200, revelationType: 'Medinan' },
    { number: 18, name: 'سُورَةُ الكَهْفِ', englishName: 'Al-Kahf', numberOfAyahs: 110, revelationType: 'Meccan' },
    { number: 36, name: 'سُورَةُ يسٓ', englishName: 'Ya-Sin', numberOfAyahs: 83, revelationType: 'Meccan' },
    { number: 67, name: 'سُورَةُ المُلْكِ', englishName: 'Al-Mulk', numberOfAyahs: 30, revelationType: 'Meccan' },
    { number: 112, name: 'سُورَةُ الإِخْلَاصِ', englishName: 'Al-Ikhlas', numberOfAyahs: 4, revelationType: 'Meccan' },
    { number: 113, name: 'سُورَةُ الفَلَقِ', englishName: 'Al-Falaq', numberOfAyahs: 5, revelationType: 'Meccan' },
    { number: 114, name: 'سُورَةُ النَّاسِ', englishName: 'An-Nas', numberOfAyahs: 6, revelationType: 'Meccan' }
  ];

  // قاموس مبسط لمعاني كلمات قرآنية شائعة + بديل تفسير الآية من التفسير الميسر
  const WORD_GLOSSARY = {
    'اللَّهِ': 'اسم الجلالة للمعبود بحق سبحانه وتعالى.',
    'الرَّحْمَٰنِ': 'ذو الرحمة الواسعة التي شملت كل شيء في الدنيا والآخرة.',
    'الرَّحِيمِ': 'الرحيم بعباده المؤمنين رحمة خاصة.',
    'الْعَالَمِينَ': 'جميع أصناف المخلوقات من الإنس والجن والملائكة وغيرهم.',
    'نَسْتَعِينُ': 'نطلب العون والتوفيق منك وحدك في كل أمورنا.',
    'الصِّرَاطَ': 'الطريق المستقيم الواضح الذي لا اعوجاج فيه.',
    'الْمُسْتَقِيمَ': 'الطريق المعتدل الموصل إلى الله وجنته.',
    'الْحَمْدُ': 'الثناء الكامل على الله بصفات الكمال مع المحبة والتعظيم.',
    'الْكِتَابُ': 'القرآن الكريم الجامع لكل خير وهداية.',
    'لِلْمُتَّقِينَ': 'للذين يتقون عذاب الله بامتثال أوامره واجتناب نواهيه.'
  };

  let surahs = [...FALLBACK_SURAHS];
  let viewMode = 'surahs';
  let khatmaTab = 'home'; // 'home' | 'plan' | 'achievements'
  let khatmaCalYear = new Date().getFullYear();
  let khatmaCalMonth = new Date().getMonth();
  let khatmaSelectedIso = ''; // 'surahs' | 'mushaf' | 'khatma' | 'marks'
  let surahFilter = 'all'; // 'all' | 'Meccan' | 'Medinan'
  let currentPage = 1;
  let currentAyahs = [];
  let fontSizeRem = 1.65;
  let isPaperMode = true;
  let isNightReading = false;
  try { isNightReading = localStorage.getItem(NIGHT_KEY) === '1'; } catch {}
  let isOverlayVisible = false;
  let lastTurnDir = '';
  let overlayHintShown = false;

  function toArabicDigits(val) {
    return String(val).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
  }
  let activeWordInfo = null; // { word, ayah }
  let activeAyahObj = null;
  const audioEl = new Audio();

  function toast(msg) {
    if (window.KonApp && typeof window.KonApp.showToast === 'function') {
      window.KonApp.showToast(msg);
    }
  }

  function readJson(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || 'null');
      return v === null ? fallback : v;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
  }

  function cleanWordKey(w) {
    return (w || '').replace(/[^\u0621-\u064A\u0671-\u06D3]/g, '');
  }

  function renderLayout() {
    container.innerHTML = `
      <div class="quran-wrap">
        <div class="quran-surah-screen">
          <div class="quran-top-bar">
            <h2>📖 المصحف الشريف</h2>
            <nav class="quran-desktop-nav" aria-label="التنقل داخل قسم القرآن">
              <button type="button" class="quran-dnav-btn ${viewMode === 'surahs' ? 'active' : ''}" data-qdesk="surahs">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v18H4.5A2.5 2.5 0 0 0 2 23V5.5Z" fill="currentColor" fill-opacity="0.16" stroke="none"></path>
                  <path d="M2 5.5A2.5 2.5 0 0 1 4.5 3H12v18H4.5A2.5 2.5 0 0 0 2 23V5.5Z"></path>
                  <path d="M22 5.5A2.5 2.5 0 0 0 19.5 3H12v18h7.5a2.5 2.5 0 0 1 2.5 2V5.5Z"></path>
                </svg>
                <span>قائمة السور</span>
              </button>
              <button type="button" class="quran-dnav-btn ${viewMode === 'mushaf' ? 'active' : ''}" data-qdesk="mushaf">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="4" y="3" width="16" height="18" rx="3" fill="currentColor" fill-opacity="0.16" stroke="none"></rect>
                  <rect x="4" y="3" width="16" height="18" rx="3"></rect>
                  <line x1="8" y1="8" x2="16" y2="8"></line>
                  <line x1="8" y1="12" x2="16" y2="12"></line>
                  <line x1="8" y1="16" x2="13" y2="16"></line>
                </svg>
                <span>صفحة المصحف</span>
              </button>
              <button type="button" class="quran-dnav-btn ${viewMode === 'khatma' ? 'active' : ''}" data-qdesk="khatma">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <rect x="3" y="4.5" width="18" height="16.5" rx="3" fill="currentColor" fill-opacity="0.16" stroke="none"></rect>
                  <rect x="3" y="4.5" width="18" height="16.5" rx="3"></rect>
                  <line x1="8" y1="2.5" x2="8" y2="6.5"></line>
                  <line x1="16" y1="2.5" x2="16" y2="6.5"></line>
                  <path d="m8.8 13.5 2.2 2.2 4.3-4.3"></path>
                </svg>
                <span>الختمة</span>
              </button>
            </nav>
          </div>

          <div id="qViewSurahs" ${viewMode !== 'surahs' ? 'hidden' : ''}>
            <div class="quran-filter-row">
              <input type="search" id="qSurahSearch" class="quran-search-input" placeholder="ابحث عن سورة بالاسم أو الرقم (مثال: البقرة، الكهف، 36)..." />

              <button type="button" class="q-btn q-btn-primary" id="qContinueLastBtn">متابعة آخر قراءة</button>
            </div>
            <div id="qSurahGrid" class="quran-surah-grid"></div>
          </div>

          <div id="qViewMushaf" ${viewMode !== 'mushaf' ? 'hidden' : ''}>
            <div class="mushaf-full-stage ${viewMode === 'mushaf' ? 'fullscreen-reading' : ''} ${isNightReading ? 'night-reading' : 'paper-mode'}" id="mushafFullStage">
              <div class="mushaf-ornament-frame">
                <div class="mushaf-running-header">
                  <span id="qHeaderSurah">سورة الفاتحة</span>
                  <span id="qHeaderJuz">الجزء ١</span>
                </div>
                <div id="qMushafPagesContent" class="mushaf-full-text" style="font-size:${fontSizeRem}rem;">جاري تحميل صفحة المصحف...</div>
                <div class="mushaf-running-footer">
                  <span id="qFooterPage" class="mushaf-page-num-pill">﴿ ${toArabicDigits(currentPage)} ﴾</span>
                </div>
              </div>
            </div>

            <!-- شريطان عائمان شفافان يظهران فقط عند لمس الصفحة لإبقاء القراءة بلا تشتيت -->
            <div id="mushafOverlayTop" class="mushaf-overlay-bar mushaf-overlay-top" ${viewMode === 'mushaf' && isOverlayVisible ? '' : 'hidden'}>
              <div style="display:flex; gap:0.3rem; align-items:center;">
                <button type="button" id="mushafExitOverlayBtn" class="mushaf-ov-btn">✕ السور</button>
                <button type="button" id="mushafToKhatmaOverlayBtn" class="mushaf-ov-btn">الختمة</button>
              </div>
              <span id="qOverlayMeta" class="mushaf-ov-meta">ص ${toArabicDigits(currentPage)} / ٦٠٤</span>
              <button type="button" id="mushafNightToggleBtn" class="mushaf-ov-btn">${isNightReading ? '☀️ ورقي' : '🌙 ليلي'}</button>
            </div>
            <div id="mushafOverlayBottom" class="mushaf-overlay-bar mushaf-overlay-bottom" ${viewMode === 'mushaf' && isOverlayVisible ? '' : 'hidden'}>
              <button type="button" id="mushafOvPrevBtn" class="mushaf-ov-btn">السابق →</button>
              <button type="button" id="mushafOvConfirmBtn" class="mushaf-ov-btn" hidden>✓ تأكيد</button>
              <button type="button" id="mushafOvBookmarkBtn" class="mushaf-ov-btn">🔖 حفظ</button>
              <button type="button" id="mushafOvNextBtn" class="mushaf-ov-btn">← التالي</button>
            </div>

            <!-- لوحة تفسير الكلمة أو إجراءات الآية عند اختيارها -->
            <div id="qDetailDrawer" class="quran-drawer-card" hidden></div>
          </div>

          <div id="qViewKhatma" ${viewMode !== 'khatma' ? 'hidden' : ''}></div>
        </div>
      </div>

      <!-- مربع صغير عند الضغط على الكلمة: زرّان فقط (نطقها / تفسيرها) -->
      <div id="wordMiniPopover" class="word-mini-popover" hidden>
        <div id="wordMiniLabel" class="word-mini-title"></div>
        <div class="word-mini-btns">
          <button type="button" id="wordBtnSpeak" class="word-mini-btn speak">🔊 نطقها</button>
          <button type="button" id="wordBtnMeaning" class="word-mini-btn">📖 تفسيرها</button>
        </div>
      </div>
    `;

    bindEvents();
    if (viewMode === 'surahs') renderSurahsList();
    if (viewMode === 'mushaf') renderCurrentPageAyahs();
    if (viewMode === 'khatma') renderKhatmaView();
    if (viewMode === 'marks') renderMarksView();
    const _bnav = document.querySelector('.bottom-nav');
    if (_bnav) _bnav.style.display = (viewMode === 'mushaf') ? 'none' : '';
  }

  function renderSurahsList() {
    const grid = document.getElementById('qSurahGrid');
    if (!grid) return;
    const q = ((document.getElementById('qSurahSearch') || {}).value || '').trim().toLowerCase();

    const filtered = surahs.filter((s) => {
      if (surahFilter !== 'all' && s.revelationType !== surahFilter) return false;
      if (!q) return true;
      return String(s.number) === q ||
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.englishName && s.englishName.toLowerCase().includes(q));
    });

    grid.innerHTML = filtered.map((s) => {
      const typeAr = s.revelationType === 'Medinan' ? 'مدنية' : 'مكية';
      return `
        <button type="button" class="quran-surah-tile" data-snum="${s.number}">
          <span class="q-surah-num">${s.number}</span>
          <span class="q-surah-info">
            <div class="q-surah-name">${s.name}</div>
            <div class="q-surah-meta">${typeAr} • ${s.numberOfAyahs} آية</div>
          </span>
        </button>
      `;
    }).join('');

    grid.querySelectorAll('.quran-surah-tile').forEach((tile) => {
      tile.addEventListener('click', () => openSurahFullScreen(Number(tile.dataset.snum)));
    });
  }

  async function openSurahFullScreen(surahNum) {
    viewMode = 'mushaf';
    isOverlayVisible = false;
    renderLayout();
    const stg = document.getElementById('mushafFullStage');
    if (stg) stg.classList.add('fullscreen-reading');
    const bnav = document.querySelector('.bottom-nav');
    if (bnav) bnav.style.display = 'none';
    const contentEl = document.getElementById('qMushafPagesContent');
    if (contentEl) contentEl.textContent = 'جاري فتح صفحة المصحف...';
    try {
      const res = await fetch(`https://api.alquran.cloud/v1/ayah/${surahNum}:1/quran-uthmani`);
      const json = await res.json();
      const page = (json.code === 200 && json.data && json.data.page) ? json.data.page : 1;
      await loadPage(page);
    } catch {
      await loadPage(1);
    }
  }

  async function loadPage(pageNum) {
    const p = Math.min(604, Math.max(1, parseInt(pageNum, 10) || 1));
    currentPage = p;
    hideWordPopover();

    const jumpInp = document.getElementById('qJumpPageNum');
    if (jumpInp) jumpInp.value = String(p);
    const hdrPage = document.getElementById('qHeaderPage');
    if (hdrPage) hdrPage.textContent = `ص ${p} / 604`;
    const ftrPage = document.getElementById('qFooterPageTxt');
    if (ftrPage) ftrPage.textContent = `صفحة ${p} من 604`;

    const contentEl = document.getElementById('qMushafPagesContent');
    if (contentEl) contentEl.textContent = 'جاري تحميل الصفحة...';

    try {
      const res = await fetch(`https://api.alquran.cloud/v1/page/${p}/quran-uthmani`);
      const json = await res.json();
      if (json.code !== 200 || !json.data || !Array.isArray(json.data.ayahs)) throw new Error('err');
      currentAyahs = json.data.ayahs;

      const first = currentAyahs[0];
      if (first) {
        const hdrS = document.getElementById('qHeaderSurah');
        if (hdrS) hdrS.textContent = first.surah.name;
        const hdrJ = document.getElementById('qHeaderJuz');
        if (hdrJ) hdrJ.textContent = `الجزء ${first.juz}`;
        writeJson(BOOKMARK_KEY, { page: p, surahName: first.surah.name });
      }
      renderCurrentPageAyahs();
    } catch {
      if (contentEl) contentEl.textContent = 'تعذر تحميل الصفحة حالياً — تحقق من الاتصال بالإنترنت.';
    }
  }

  function renderCurrentPageAyahs() {
    const contentEl = document.getElementById('qMushafPagesContent');
    if (!contentEl || !currentAyahs.length) return;

    let html = '';
    let prevSurah = -1;

    currentAyahs.forEach((ayah, idx) => {
      if (ayah.surah.number !== prevSurah) {
        if (ayah.numberInSurah === 1) {
          html += `<div class="mushaf-surah-banner">${ayah.surah.name}</div>`;
          if (ayah.surah.number !== 1 && ayah.surah.number !== 9) {
            html += `<div class="mushaf-basmala-line">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`;
          }
        }
        prevSurah = ayah.surah.number;
      }

      let txt = ayah.text;
      if (ayah.numberInSurah === 1 && ayah.surah.number !== 1) {
        txt = txt.replace(/^بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*/, '');
      }

      const words = txt.split(/\s+/).filter(Boolean);
      const wordHtml = words.map((w) => `<span class="q-word" data-aidx="${idx}" data-word="${w.replace(/"/g, '&quot;')}">${w}</span>`).join(' ');
      html += `${wordHtml} <span class="q-ayah-num" data-aidx="${idx}">﴿${ayah.numberInSurah}﴾</span> `;
    });

    contentEl.innerHTML = html;

    // الضغط على كلمة: يفتح مربعًا صغيرًا بزرين فقط (نطقها / تفسيرها)
    contentEl.querySelectorAll('.q-word').forEach((wEl) => {
      wEl.addEventListener('click', (ev) => {
        ev.stopPropagation();
        contentEl.querySelectorAll('.q-word.active-word').forEach((el) => el.classList.remove('active-word'));
        wEl.classList.add('active-word');
        const idx = Number(wEl.dataset.aidx);
        activeWordInfo = { word: wEl.dataset.word, ayah: currentAyahs[idx] };
        showWordPopoverNear(wEl, activeWordInfo.word);
      });
    });

    // الضغط على رقم الآية: يفتح خيارات الآية
    contentEl.querySelectorAll('.q-ayah-num').forEach((aEl) => {
      aEl.addEventListener('click', (ev) => {
        ev.stopPropagation();
        hideWordPopover();
        const idx = Number(aEl.dataset.aidx);
        activeAyahObj = currentAyahs[idx];
        openAyahDrawer(activeAyahObj);
      });
    });
  }

  function showWordPopoverNear(targetEl, word) {
    const pop = document.getElementById('wordMiniPopover');
    const lbl = document.getElementById('wordMiniLabel');
    if (!pop || !lbl) return;
    lbl.textContent = word;
    pop.hidden = false;

    const rect = targetEl.getBoundingClientRect();
    const popW = 160;
    const left = Math.min(window.innerWidth - popW - 10, Math.max(10, rect.left + rect.width / 2 - popW / 2));
    const top = rect.top > 85 ? rect.top - 76 : rect.bottom + 8;
    pop.style.left = `${left}px`;
    pop.style.top = `${top}px`;
  }

  function hideWordPopover() {
    const pop = document.getElementById('wordMiniPopover');
    if (pop) pop.hidden = true;
    container.querySelectorAll('.q-word.active-word').forEach((el) => el.classList.remove('active-word'));
  }

  function speakWordAudio(word, ayah) {
    if (ayah) {
      const s = String((ayah.surah && ayah.surah.number) || 1).padStart(3, '0');
      const a = String(ayah.numberInSurah || 1).padStart(3, '0');
      audioEl.src = `https://everyayah.com/data/Alafasy_128kbps/${s}${a}.mp3`;
      audioEl.play().catch(() => {});
    }
    if ('speechSynthesis' in window && word) {
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(word);
        u.lang = 'ar-SA';
        u.rate = 0.85;
        window.speechSynthesis.speak(u);
      } catch {}
    }
  }

  async function showWordMeaningDrawer(info) {
    if (!info) return;
    const drawer = document.getElementById('qDetailDrawer');
    if (!drawer) return;
    drawer.hidden = false;
    const key = cleanWordKey(info.word);
    const directMeaning = WORD_GLOSSARY[info.word] || WORD_GLOSSARY[key];

    let ayahTafsir = '';
    if (info.ayah) {
      try {
        const r = await fetch(`https://api.alquran.cloud/v1/ayah/${info.ayah.number}/ar.muyassar`);
        const j = await r.json();
        if (j.code === 200 && j.data) ayahTafsir = j.data.text;
      } catch {}
    }

    drawer.innerHTML = `
      <div class="quran-drawer-head">
        <strong style="color:var(--accent); font-family:'Amiri',serif; font-size:1.25rem;">${info.word}</strong>
        <button type="button" class="q-btn" id="qCloseDrawerBtn">✕</button>
      </div>
      <p style="margin:0 0 0.45rem;"><strong>معنى الكلمة:</strong> ${directMeaning || 'اضغط «نطقها» لسماع التلاوة، وفيما يلي تفسير الآية الواردة فيها:'}</p>
      ${ayahTafsir ? `<p style="margin:0; color:var(--text-muted); font-size:0.86rem;"><strong>التفسير الميسر للآية:</strong> ${ayahTafsir}</p>` : ''}
    `;
    const cBtn = document.getElementById('qCloseDrawerBtn');
    if (cBtn) cBtn.onclick = () => { drawer.hidden = true; };
  }

  function openAyahDrawer(ayah) {
    if (!ayah) return;
    const drawer = document.getElementById('qDetailDrawer');
    if (!drawer) return;
    drawer.hidden = false;
    const s = String((ayah.surah && ayah.surah.number) || 1).padStart(3, '0');
    const a = String(ayah.numberInSurah || 1).padStart(3, '0');

    drawer.innerHTML = `
      <div class="quran-drawer-head">
        <strong style="color:var(--accent);">${ayah.surah.name} • آية ${ayah.numberInSurah}</strong>
        <button type="button" class="q-btn" id="qCloseDrawerBtn">✕</button>
      </div>
      <p style="font-family:'Amiri',serif; font-size:1.25rem; margin:0 0 0.6rem;">${ayah.text}</p>
      <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
        <button type="button" class="q-btn q-btn-primary" id="qDrwListen">🔊 استماع</button>
        <button type="button" class="q-btn" id="qDrwCopy">📋 نسخ</button>
        <button type="button" class="q-btn" id="qDrwFav">⭐ مفضلة</button>
        <button type="button" class="q-btn" id="qDrwShare">🔗 مشاركة</button>
      </div>
    `;
    document.getElementById('qCloseDrawerBtn').onclick = () => { drawer.hidden = true; };
    document.getElementById('qDrwListen').onclick = () => {
      audioEl.src = `https://everyayah.com/data/Alafasy_128kbps/${s}${a}.mp3`;
      audioEl.play().catch(() => {});
    };
    document.getElementById('qDrwCopy').onclick = () => {
      navigator.clipboard.writeText(`${ayah.text} (${ayah.surah.name} : ${ayah.numberInSurah})`).then(() => toast('تم نسخ الآية ✓'));
    };
    document.getElementById('qDrwFav').onclick = () => {
      const favs = readJson(FAVS_KEY, []);
      favs.unshift({ number: ayah.number, surahName: ayah.surah.name, numberInSurah: ayah.numberInSurah, page: currentPage, text: ayah.text });
      writeJson(FAVS_KEY, favs);
      toast('تمت الإضافة للمفضلة ⭐');
    };
    document.getElementById('qDrwShare').onclick = () => {
      const txt = `${ayah.text} (${ayah.surah.name} : ${ayah.numberInSurah})`;
      if (navigator.share) navigator.share({ text: txt }).catch(() => {});
      else navigator.clipboard.writeText(txt).then(() => toast('تم نسخ الآية للمشاركة ✓'));
    };
  }

  // وصف محتوى صفحات مصحف المدينة (604 صفحات) بدلاً من كتابة "من صفحة كذا لكذا"
  function describePageRange(fromP, toP) {
    const startS = surahs.find((s) => s.number === 1);
    if (fromP <= 1 && toP >= 604) return 'المصحف الكامل (من الفاتحة إلى الناس)';
    const parts = [];
    if (fromP === 1) parts.push('الفاتحة وبداية البقرة');
    if (fromP >= 502 && toP <= 521) parts.push('الأحقاف ومحمد والفتح والحجرات وق والذاريات');
    else if (fromP >= 522 && toP <= 541) parts.push('الذاريات والطور والنجم والقمر والرحمن والواقعة والحديد');
    else if (fromP >= 542 && toP <= 561) parts.push('المجادلة والحشر والممتحنة والصف والجمعة والمنافقون والتغابن والطلاق والتحريم');
    else {
      // محاولة إيجاد أقرب سورة لموضع الصفحة
      const approxSurah = Math.max(1, Math.min(114, Math.round((fromP / 604) * 114)));
      const found = surahs.find((s) => s.number === approxSurah);
      if (found) parts.push(`مقرر تلاوة حول ${found.name}`);
      else parts.push('مقرر تلاوة يومي من المصحف');
    }
    return parts.join(' • ');
  }

  function buildDetailedSchedule(k) {
    const days = Math.max(1, parseInt(k.days, 10) || 30);
    const totalPages = 604;
    const perDay = Math.max(1, Math.ceil(totalPages / days));
    const rows = [];
    let cursor = 1;

    for (let d = 1; d <= days && cursor <= totalPages; d++) {
      const toP = Math.min(totalPages, cursor + perDay - 1);
      const prevDesc = cursor > 1 ? `مراجعة ورد الأمس (${describePageRange(Math.max(1, cursor - perDay), cursor - 1)})` : 'بداية الختمة بتركيز وخشوع';
      rows.push({
        day: d,
        contentLabel: describePageRange(cursor, toP),
        reviewLabel: prevDesc
      });
      cursor = toP + 1;
    }

    return { rows, totalPages, perDay };
  }

  // ===== نظام الختمة الذكي (المرحلة الأولى: الختمة الفردية الأساسية) =====
  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function addDaysIso(isoDate, daysToAdd) {
    const d = new Date(isoDate + 'T00:00:00');
    d.setDate(d.getDate() + daysToAdd);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function diffDaysIso(fromIso, toIso) {
    const a = new Date(fromIso + 'T00:00:00').getTime();
    const b = new Date(toIso + 'T00:00:00').getTime();
    return Math.round((b - a) / 86400000);
  }

  function formatArDate(isoDate) {
    if (!isoDate) return '—';
    try {
      return new Date(isoDate + 'T00:00:00').toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch {
      return isoDate;
    }
  }

  // توزيع صحيح متوازن للصفحات بحيث يساوي المجموع الإجمالي 604 بالضبط
  function computeBalancedDayTarget(totalPages, totalDays, dayIndex1Based) {
    const safeTotal = Math.max(0, totalPages);
    const safeDays = Math.max(1, totalDays);
    const base = Math.floor(safeTotal / safeDays);
    const rem = safeTotal % safeDays;
    const idx = Math.max(1, Math.min(safeDays, dayIndex1Based));
    return base + (idx <= rem ? 1 : 0);
  }

  function computeCumulativeTargetByDay(totalPages, totalDays, dayIndex1Based) {
    const safeTotal = Math.max(0, totalPages);
    const safeDays = Math.max(1, totalDays);
    const base = Math.floor(safeTotal / safeDays);
    const rem = safeTotal % safeDays;
    const clampedDay = Math.max(0, Math.min(safeDays, dayIndex1Based));
    return base * clampedDay + Math.min(clampedDay, rem);
  }

  function computePrayerSplitText(pages) {
    const p = Math.max(1, pages);
    const low = Math.floor(p / 5);
    const high = Math.ceil(p / 5);
    if (p < 5) return `≈ ${toArabicDigits(p)} صفحات في أي وقت يناسبك اليوم`;
    if (low === high) return `≈ ${toArabicDigits(low)} صفحات بعد كل صلاة`;
    return `≈ ${toArabicDigits(low)} إلى ${toArabicDigits(high)} صفحات بعد كل صلاة`;
  }

  function loadKhatmaStore() {
    const existing = readJson(KHATMA_V3_KEY, null);
    if (existing && Array.isArray(existing.khatmas)) return existing;

    // ترحيل تلقائي آمن من النسخة القديمة إن وجدت حتى لا تضيع بيانات المستخدم
    const legacy = readJson(KHATMA_KEY, null);
    const store = { activeId: null, khatmas: [], completedHistory: [] };
    if (legacy && (legacy.days || legacy.currentPage || legacy.completedKhatmas)) {
      const start = legacy.startDate || todayIso();
      const days = Math.max(1, parseInt(legacy.days, 10) || 30);
      const id = 'k_' + Date.now();
      const migrated = {
        id,
        title: `ختمة ${toArabicDigits(days)} يوماً`,
        type: 'timed',
        days,
        startDate: start,
        targetEndDate: addDaysIso(start, days - 1),
        totalPages: MUSHAF_TOTAL_PAGES,
        startPage: 1,
        currentPage: Math.max(0, Math.min(MUSHAF_TOTAL_PAGES, parseInt(legacy.currentPage, 10) || 0)),
        reminderTime: '05:30',
        reminderEnabled: true,
        status: 'active',
        dailyLogs: {},
        completedAt: null
      };
      store.khatmas.push(migrated);
      store.activeId = id;
      if (legacy.completedKhatmas > 0) {
        for (let i = 0; i < legacy.completedKhatmas; i++) {
          store.completedHistory.push({
            title: 'ختمة سابقة مكتملة',
            startDate: start,
            completedAt: start,
            totalPages: MUSHAF_TOTAL_PAGES
          });
        }
      }
      writeJson(KHATMA_V3_KEY, store);
    }
    return store;
  }

  function saveKhatmaStore(store) {
    writeJson(KHATMA_V3_KEY, store);
  }

  function getActiveKhatma() {
    const store = loadKhatmaStore();
    if (!store.khatmas.length) return { store, active: null };
    let active = store.khatmas.find((x) => x.id === store.activeId && x.status === 'active');
    if (!active) active = store.khatmas.find((x) => x.status === 'active') || null;
    if (active && store.activeId !== active.id) {
      store.activeId = active.id;
      saveKhatmaStore(store);
    }
    return { store, active };
  }

  function computeKhatmaMetrics(k) {
    const total = k.totalPages || MUSHAF_TOTAL_PAGES;
    const readPages = Math.max(0, Math.min(total, k.currentPage || 0));
    const remainingPages = Math.max(0, total - readPages);
    const pct = Math.min(100, Math.round((readPages / total) * 100));
    const today = todayIso();
    const logs = k.dailyLogs || {};
    const todayLog = logs[today] || { pages: 0 };
    const todayRead = Math.max(0, todayLog.pages || 0);

    let dayIndex = 1;
    let daysLeft = null;
    let todayTarget = 5;
    let expectedTotal = 0;
    let behindPages = 0;

    if (k.type === 'timed' && k.days > 0) {
      dayIndex = Math.max(1, diffDaysIso(k.startDate, today) + 1);
      daysLeft = Math.max(1, k.days - dayIndex + 1);
      todayTarget = computeBalancedDayTarget(total, k.days, dayIndex);
      expectedTotal = computeCumulativeTargetByDay(total, k.days, Math.min(k.days, dayIndex));
      behindPages = Math.max(0, expectedTotal - readPages);
    } else {
      dayIndex = Math.max(1, diffDaysIso(k.startDate, today) + 1);
      todayTarget = Math.max(1, parseInt(k.dailyTargetOpen, 10) || 4);
    }

    const todayRemaining = Math.max(0, todayTarget - todayRead);
    const todayPct = Math.min(100, Math.round((todayRead / Math.max(1, todayTarget)) * 100));
    const nextPageToRead = Math.min(MUSHAF_TOTAL_PAGES, Math.max(1, readPages + 1));

    return {
      total,
      readPages,
      remainingPages,
      pct,
      today,
      dayIndex,
      daysLeft,
      todayTarget,
      todayRead,
      todayRemaining,
      todayPct,
      expectedTotal,
      behindPages,
      nextPageToRead
    };
  }

  function recordKhatmaProgress(newLastPage, source) {
    const { store, active } = getActiveKhatma();
    if (!active) {
      toast('ابدأ ختمة أولاً لتسجيل قراءتك');
      return false;
    }
    const clampedPage = Math.max(0, Math.min(active.totalPages || MUSHAF_TOTAL_PAGES, parseInt(newLastPage, 10) || 0));
    const prevPage = Math.max(0, active.currentPage || 0);
    if (clampedPage < prevPage) {
      toast(`آخر صفحة مؤكدة هي ${toArabicDigits(prevPage)} — اختر رقم صفحة أكبر أو مساوٍ`);
      return false;
    }
    const delta = clampedPage - prevPage;
    const today = todayIso();
    const m = computeKhatmaMetrics(active);
    active.dailyLogs = active.dailyLogs || {};
    const existingLog = active.dailyLogs[today] || { pages: 0, target: m.todayTarget, lastPage: prevPage, source };
    existingLog.pages = (existingLog.pages || 0) + delta;
    existingLog.target = m.todayTarget;
    existingLog.lastPage = clampedPage;
    existingLog.source = source || 'mushaf';
    existingLog.updatedAt = new Date().toISOString();
    active.dailyLogs[today] = existingLog;
    active.currentPage = clampedPage;

    if (clampedPage >= (active.totalPages || MUSHAF_TOTAL_PAGES)) {
      active.status = 'completed';
      active.completedAt = today;
      store.completedHistory = store.completedHistory || [];
      store.completedHistory.unshift({
        id: active.id,
        title: active.title,
        startDate: active.startDate,
        completedAt: today,
        totalPages: active.totalPages || MUSHAF_TOTAL_PAGES
      });
      store.activeId = null;
      saveKhatmaStore(store);
      toast('تقبّل الله منك! أتممت الختمة المباركة 🎉');
    } else {
      saveKhatmaStore(store);
      if (delta > 0) {
        toast(`تم تسجيل ${toArabicDigits(delta)} ${delta === 1 ? 'صفحة' : 'صفحات'} بنجاح ✓`);
      } else {
        toast(`تم تحديث موضعك عند صفحة ${toArabicDigits(clampedPage)} ✓`);
      }
    }
    updateMushafOverlayKhatmaBtn();
    return true;
  }

  function updateMushafOverlayKhatmaBtn() {
    const btn = document.getElementById('mushafOvConfirmBtn');
    if (!btn) return;
    const { active } = getActiveKhatma();
    if (!active) {
      btn.hidden = true;
      return;
    }
    btn.hidden = false;
    btn.textContent = `✓ تأكيد ص ${toArabicDigits(currentPage)}`;
  }

  function openNewKhatmaModal() {
    let backdrop = document.getElementById('khatmaNewModal');
    if (backdrop) backdrop.remove();

    backdrop = document.createElement('div');
    backdrop.id = 'khatmaNewModal';
    backdrop.className = 'khatma-modal-backdrop';
    let selectedMode = '30';
    const today = todayIso();

    function calcPreview(mode, customDaysVal) {
      if (mode === 'open') {
        return 'ختمة مفتوحة بدون موعد انتهاء — اقرأ بوتيرة هادئة تناسب يومك، ويُقترح ٤ صفحات يومياً.';
      }
      const d = mode === 'custom' ? Math.max(1, parseInt(customDaysVal, 10) || 45) : parseInt(mode, 10);
      const base = Math.floor(MUSHAF_TOTAL_PAGES / d);
      const rem = MUSHAF_TOTAL_PAGES % d;
      const distText = rem === 0
        ? `${toArabicDigits(base)} صفحة يومياً بالضبط`
        : `${toArabicDigits(base)} صفحة (${toArabicDigits(d - rem)} يوماً) و${toArabicDigits(base + 1)} صفحة (${toArabicDigits(rem)} ${rem === 1 ? 'يوم' : 'أيام'}) — المجموع ٦٠٤ صفحات`;
      return `${distText} • ${computePrayerSplitText(Math.ceil(MUSHAF_TOTAL_PAGES / d))}`;
    }

    backdrop.innerHTML = `
      <div class="khatma-modal-card" role="dialog" aria-modal="true">
        <div class="khatma-modal-head">
          <h3>+ ابدأ ختمة جديدة</h3>
          <button type="button" class="q-btn" id="kmNewCloseBtn">إغلاق</button>
        </div>

        <div class="khatma-field">
          <label>اختر مدة الختمة</label>
          <div class="khatma-preset-grid">
            <button type="button" class="khatma-preset-btn selected" data-kmode="30">٣٠ يوماً<small>~٢٠ ص/يوم</small></button>
            <button type="button" class="khatma-preset-btn" data-kmode="60">٦٠ يوماً<small>~١٠ ص/يوم</small></button>
            <button type="button" class="khatma-preset-btn" data-kmode="90">٩٠ يوماً<small>~٧ ص/يوم</small></button>
            <button type="button" class="khatma-preset-btn" data-kmode="120">١٢٠ يوماً<small>~٥ ص/يوم</small></button>
            <button type="button" class="khatma-preset-btn" data-kmode="custom">مدة مخصصة<small>حدد بنفسك</small></button>
            <button type="button" class="khatma-preset-btn" data-kmode="open">مفتوحة<small>بلا موعد</small></button>
          </div>
        </div>

        <div class="khatma-field" id="kmCustomDaysWrap" hidden>
          <label for="kmCustomDaysInput">عدد الأيام</label>
          <input type="number" id="kmCustomDaysInput" class="q-input" min="1" max="730" value="45" />
        </div>

        <div class="khatma-preview-calc" id="kmCalcPreview">${calcPreview('30', 45)}</div>

        <div class="khatma-field">
          <label for="kmStartDateInput">تاريخ البداية</label>
          <input type="date" id="kmStartDateInput" class="q-input" value="${today}" />
        </div>

        <div class="khatma-field">
          <label for="kmReminderTimeInput">وقت التذكير اليومي (اختياري)</label>
          <input type="time" id="kmReminderTimeInput" class="q-input" value="05:30" />
        </div>

        <button type="button" class="khatma-primary-cta" id="kmCreateConfirmBtn">اعتماد وبدء الختمة</button>
      </div>
    `;

    document.body.appendChild(backdrop);

    const previewEl = backdrop.querySelector('#kmCalcPreview');
    const customWrap = backdrop.querySelector('#kmCustomDaysWrap');
    const customInp = backdrop.querySelector('#kmCustomDaysInput');

    backdrop.querySelectorAll('[data-kmode]').forEach((btn) => {
      btn.onclick = () => {
        selectedMode = btn.dataset.kmode;
        backdrop.querySelectorAll('[data-kmode]').forEach((b) => b.classList.remove('selected'));
        btn.classList.add('selected');
        customWrap.hidden = selectedMode !== 'custom';
        previewEl.textContent = calcPreview(selectedMode, customInp.value);
      };
    });

    customInp.oninput = () => {
      if (selectedMode === 'custom') {
        previewEl.textContent = calcPreview('custom', customInp.value);
      }
    };

    const closeModal = () => backdrop.remove();
    backdrop.querySelector('#kmNewCloseBtn').onclick = closeModal;
    backdrop.onclick = (e) => { if (e.target === backdrop) closeModal(); };

    backdrop.querySelector('#kmCreateConfirmBtn').onclick = () => {
      const startDate = backdrop.querySelector('#kmStartDateInput').value || today;
      const reminderTime = backdrop.querySelector('#kmReminderTimeInput').value || '05:30';
      const isOpen = selectedMode === 'open';
      const days = isOpen
        ? null
        : (selectedMode === 'custom' ? Math.max(1, Math.min(730, parseInt(customInp.value, 10) || 45)) : parseInt(selectedMode, 10));

      const store = loadKhatmaStore();
      // إيقاف أي ختمة نشطة حالية مؤقتاً دون حذفها
      store.khatmas.forEach((x) => {
        if (x.status === 'active') x.status = 'paused';
      });
      const id = 'k_' + Date.now();
      const newKhatma = {
        id,
        title: isOpen ? 'ختمة مفتوحة هادئة' : `ختمة ${toArabicDigits(days)} يوماً`,
        type: isOpen ? 'open' : 'timed',
        days,
        startDate,
        targetEndDate: isOpen ? null : addDaysIso(startDate, days - 1),
        totalPages: MUSHAF_TOTAL_PAGES,
        startPage: 1,
        currentPage: 0,
        dailyTargetOpen: 4,
        reminderTime,
        reminderEnabled: Boolean(reminderTime),
        status: 'active',
        dailyLogs: {},
        completedAt: null
      };
      store.khatmas.unshift(newKhatma);
      store.activeId = id;
      saveKhatmaStore(store);
      closeModal();
      khatmaTab = 'home';
      renderKhatmaView();
      updateMushafOverlayKhatmaBtn();
      toast(`بدأت ${newKhatma.title} — تقبّل الله منك ✓`);
    };
  }

  function openLogReadingModal(active) {
    let backdrop = document.getElementById('khatmaLogModal');
    if (backdrop) backdrop.remove();

    const m = computeKhatmaMetrics(active);
    let source = 'mushaf';
    const suggestedMushafPage = Math.max(m.readPages, Math.min(MUSHAF_TOTAL_PAGES, currentPage || m.nextPageToRead));
    const suggestedPaperPage = Math.min(MUSHAF_TOTAL_PAGES, Math.max(1, m.readPages + m.todayRemaining));

    backdrop = document.createElement('div');
    backdrop.id = 'khatmaLogModal';
    backdrop.className = 'khatma-modal-backdrop';
    backdrop.innerHTML = `
      <div class="khatma-modal-card" role="dialog" aria-modal="true">
        <div class="khatma-modal-head">
          <h3>تسجيل قراءة اليوم</h3>
          <button type="button" class="q-btn" id="kmLogCloseBtn">إغلاق</button>
        </div>

        <div class="khatma-source-tabs">
          <button type="button" class="khatma-source-btn active" data-ksrc="mushaf">📱 المصحف الإلكتروني</button>
          <button type="button" class="khatma-source-btn" data-ksrc="paper">📖 مصحف ورقي</button>
        </div>

        <div class="khatma-field">
          <label for="kmLogPageInput" id="kmLogLabel">آخر صفحة أتممت قراءتها (موضعك الحالي: ${toArabicDigits(m.readPages)})</label>
          <input type="number" id="kmLogPageInput" class="q-input" min="${Math.max(1, m.readPages)}" max="604" value="${suggestedMushafPage}" />
        </div>

        <div class="khatma-preview-calc" id="kmLogPreview"></div>

        <button type="button" class="khatma-primary-cta" id="kmLogSaveBtn">تأكيد وحفظ التقدم</button>
      </div>
    `;

    document.body.appendChild(backdrop);

    const pageInp = backdrop.querySelector('#kmLogPageInput');
    const previewEl = backdrop.querySelector('#kmLogPreview');

    function updatePreview() {
      const targetP = Math.max(0, Math.min(MUSHAF_TOTAL_PAGES, parseInt(pageInp.value, 10) || 0));
      const delta = Math.max(0, targetP - m.readPages);
      previewEl.textContent = delta > 0
        ? `سيُضاف ${toArabicDigits(delta)} ${delta === 1 ? 'صفحة' : 'صفحات'} إلى إنجاز اليوم (${source === 'paper' ? 'مصحف ورقي' : 'المصحف الإلكتروني'}).`
        : 'اختر رقم صفحة أكبر من موضعك الحالي لتسجيل صفحات جديدة.';
    }
    updatePreview();

    backdrop.querySelectorAll('[data-ksrc]').forEach((btn) => {
      btn.onclick = () => {
        source = btn.dataset.ksrc;
        backdrop.querySelectorAll('[data-ksrc]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        pageInp.value = source === 'paper' ? suggestedPaperPage : suggestedMushafPage;
        updatePreview();
      };
    });

    pageInp.oninput = updatePreview;
    const closeModal = () => backdrop.remove();
    backdrop.querySelector('#kmLogCloseBtn').onclick = closeModal;
    backdrop.onclick = (e) => { if (e.target === backdrop) closeModal(); };

    backdrop.querySelector('#kmLogSaveBtn').onclick = () => {
      const ok = recordKhatmaProgress(pageInp.value, source);
      if (ok) {
        closeModal();
        renderKhatmaView();
      }
    };
  }

  // ===== حسابات المرحلة الثانية والثالثة: التقويم، السلسلة، التعويض، والشهادة =====
  function computeStreakAndStats(store) {
    const allLogsByDate = {};
    store.khatmas.forEach((kh) => {
      const logs = kh.dailyLogs || {};
      Object.keys(logs).forEach((iso) => {
        const entry = logs[iso];
        if (!entry || !entry.pages) return;
        allLogsByDate[iso] = (allLogsByDate[iso] || 0) + entry.pages;
      });
    });

    const today = todayIso();
    const activeDates = Object.keys(allLogsByDate).filter((d) => allLogsByDate[d] > 0).sort();

    // أطول سلسلة التزام متتالية
    let longest = 0;
    let run = 0;
    for (let i = 0; i < activeDates.length; i++) {
      if (i === 0) run = 1;
      else if (diffDaysIso(activeDates[i - 1], activeDates[i]) === 1) run += 1;
      else run = 1;
      if (run > longest) longest = run;
    }

    // السلسلة الحالية (تقبل اليوم أو أمس حتى لا ينكسر حماس المستخدم مبكراً)
    let current = 0;
    let cursor = allLogsByDate[today] > 0 ? today : addDaysIso(today, -1);
    while (allLogsByDate[cursor] > 0) {
      current += 1;
      cursor = addDaysIso(cursor, -1);
    }

    // إجمالي آخر 7 أيام وهذا الشهر
    const weekStart = addDaysIso(today, -6);
    const monthPrefix = today.slice(0, 7);
    let weekPages = 0;
    let monthPages = 0;
    let allTimeLogged = 0;
    Object.keys(allLogsByDate).forEach((iso) => {
      const p = allLogsByDate[iso];
      allTimeLogged += p;
      if (iso >= weekStart && iso <= today) weekPages += p;
      if (iso.startsWith(monthPrefix)) monthPages += p;
    });

    const completedCount = (store.completedHistory || []).length;
    const totalFromKhatmas = store.khatmas.reduce((acc, x) => acc + (x.status === 'completed' ? 0 : (x.currentPage || 0)), 0)
      + completedCount * MUSHAF_TOTAL_PAGES;

    return {
      currentStreak: current,
      longestStreak: longest,
      commitmentDays: activeDates.length,
      weekPages,
      monthPages,
      totalPages: Math.max(allTimeLogged, totalFromKhatmas),
      completedCount
    };
  }

  function loadReminderPrefs(store) {
    return {
      enabled: true,
      time: '05:30',
      countPerDay: 1,
      days: [0, 1, 2, 3, 4, 5, 6], // 0=الأحد .. 6=السبت
      ...(store.reminderPrefs || {})
    };
  }

  function openCertificateModal(certItem) {
    let backdrop = document.getElementById('khatmaCertModal');
    if (backdrop) backdrop.remove();
    backdrop = document.createElement('div');
    backdrop.id = 'khatmaCertModal';
    backdrop.className = 'khatma-modal-backdrop';
    backdrop.innerHTML = `
      <div class="khatma-modal-card" role="dialog" aria-modal="true">
        <div class="khatma-modal-head">
          <h3>شهادة إتمام الختمة</h3>
          <button type="button" class="q-btn" id="kmCertCloseBtn">إغلاق</button>
        </div>
        <div class="khatma-field">
          <label for="kmCertNameInp">الاسم على الشهادة (اختياري)</label>
          <input type="text" id="kmCertNameInp" class="q-input" placeholder="مثال: عبد الله" />
        </div>
        <canvas id="kmCertCanvas" width="1080" height="1080" class="khatma-cert-canvas-preview"></canvas>
        <div class="khatma-secondary-row">
          <button type="button" class="khatma-primary-cta" id="kmCertDownloadBtn">⬇ تحميل الشهادة</button>
          <button type="button" class="khatma-soft-btn" id="kmCertShareBtn">مشاركة الإنجاز</button>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    const canvas = backdrop.querySelector('#kmCertCanvas');
    const nameInp = backdrop.querySelector('#kmCertNameInp');

    function drawCert(holderName) {
      const ctx = canvas.getContext('2d');
      const W = 1080, H = 1080;
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#0f2544');
      grad.addColorStop(0.55, '#193b6b');
      grad.addColorStop(1, '#0c1c33');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // إطار ذهبي مزدوج
      ctx.strokeStyle = '#e0b04b';
      ctx.lineWidth = 10;
      ctx.strokeRect(46, 46, W - 92, H - 92);
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(224,176,75,0.65)';
      ctx.strokeRect(68, 68, W - 136, H - 136);

      ctx.textAlign = 'center';
      ctx.direction = 'rtl';

      ctx.fillStyle = '#e8c46d';
      ctx.font = 'bold 42px Amiri, serif';
      ctx.fillText('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', W / 2, 195);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 62px Cairo, sans-serif';
      ctx.fillText('شهادة إتمام ختمة القرآن الكريم', W / 2, 315);

      ctx.fillStyle = '#e0b04b';
      ctx.font = 'bold 34px Cairo, sans-serif';
      ctx.fillText('تطبيق كن مع الله', W / 2, 385);

      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = '32px Cairo, sans-serif';
      ctx.fillText('يتقدم بأسمى آيات التهنئة إلى', W / 2, 505);

      ctx.fillStyle = '#f5dc93';
      ctx.font = 'bold 58px Cairo, sans-serif';
      ctx.fillText(holderName && holderName.trim() ? holderName.trim() : 'قارئ القرآن الكريم', W / 2, 595);

      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.font = '30px Cairo, sans-serif';
      ctx.fillText(`لإتمام ${certItem.title || 'ختمة القرآن الكريم'} (${toArabicDigits(certItem.totalPages || 604)} صفحة)`, W / 2, 695);

      ctx.fillStyle = '#c8d6ea';
      ctx.font = '26px Cairo, sans-serif';
      ctx.fillText(`تاريخ الإتمام: ${formatArDate(certItem.completedAt || todayIso())}`, W / 2, 775);

      ctx.fillStyle = '#e0b04b';
      ctx.font = 'bold 34px Amiri, serif';
      ctx.fillText('«خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ»', W / 2, 910);
    }

    drawCert('');
    nameInp.oninput = () => drawCert(nameInp.value);

    backdrop.querySelector('#kmCertCloseBtn').onclick = () => backdrop.remove();
    backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };

    backdrop.querySelector('#kmCertDownloadBtn').onclick = () => {
      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'khatma-certificate.png';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast('تم تحميل شهادة الإتمام ✓');
      }, 'image/png');
    };

    backdrop.querySelector('#kmCertShareBtn').onclick = async () => {
      const shareText = `الحمد لله أتممت ${certItem.title || 'ختمة القرآن الكريم'} عبر تطبيق كن مع الله.`;
      if (navigator.share) {
        try {
          await navigator.share({ title: 'شهادة إتمام ختمة القرآن', text: shareText });
          return;
        } catch {}
      }
      try {
        await navigator.clipboard.writeText(shareText);
        toast('تم نسخ نص التهنئة لمشاركته ✓');
      } catch {
        toast('يمكنك تحميل الشهادة ومشاركتها');
      }
    };
  }

  function renderPlanTabHtml(store, active) {
    const today = todayIso();
    if (!khatmaSelectedIso) khatmaSelectedIso = today;

    // 1. بطاقة التعويض الذكي (لا تغيّر الخطة أبداً إلا بموافقة المستخدم)
    let catchupHtml = '';
    if (active && active.type === 'timed' && active.days > 0) {
      const m = computeKhatmaMetrics(active);
      if (m.behindPages > 0) {
        const remainingDaysIncToday = Math.max(1, m.daysLeft);
        const suggestedDaily = Math.max(1, Math.ceil(m.remainingPages / remainingDaysIncToday));
        const originalDaily = Math.max(1, Math.ceil(MUSHAF_TOTAL_PAGES / active.days));
        const extraDaysNeeded = Math.max(1, Math.ceil(m.remainingPages / originalDaily) - remainingDaysIncToday);
        const extendedEnd = addDaysIso(active.targetEndDate || today, extraDaysNeeded);
        catchupHtml = `
          <div class="khatma-catchup-box">
            <strong>اقتراح إعادة الجدولة الهادئة</strong>
            <p>يتبقى لك <strong>${toArabicDigits(m.remainingPages)}</strong> صفحة، وأنت متأخر عن جدولك بـ <strong>${toArabicDigits(m.behindPages)}</strong> صفحة. الخطة لن تتغير إلا باختيارك:</p>
            <div class="khatma-list-actions">
              <button type="button" class="q-btn q-btn-primary" id="qkCatchupSpreadBtn">توزيع المتبقي (${toArabicDigits(suggestedDaily)} ص/يوم)</button>
              <button type="button" class="q-btn" id="qkCatchupExtendBtn">تمديد الموعد إلى ${formatArDate(extendedEnd)}</button>
            </div>
          </div>
        `;
      }
    }

    // 2. التقويم الشهري التفاعلي
    const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    const weekDays = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
    const firstDayObj = new Date(khatmaCalYear, khatmaCalMonth, 1);
    const daysInMonth = new Date(khatmaCalYear, khatmaCalMonth + 1, 0).getDate();
    const startWeekday = firstDayObj.getDay();
    const logs = (active && active.dailyLogs) ? active.dailyLogs : {};

    let cellsHtml = '';
    for (let b = 0; b < startWeekday; b++) {
      cellsHtml += '<div class="khatma-mday empty"></div>';
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${khatmaCalYear}-${String(khatmaCalMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const log = logs[iso];
      const isFuture = iso > today;
      const isToday = iso === today;
      let cls = '';
      if (log && log.pages > 0) {
        const tgt = log.target || (active && active.type === 'timed' ? Math.ceil(604 / active.days) : 4);
        cls = log.pages >= tgt ? 'done' : 'partial';
      } else if (isFuture) {
        cls = 'future';
      } else if (active && iso >= active.startDate) {
        cls = 'missed';
      }
      if (isToday) cls += ' today';
      if (iso === khatmaSelectedIso) cls += ' selected';
      cellsHtml += `<button type="button" class="khatma-mday ${cls}" data-caliso="${iso}">${toArabicDigits(day)}</button>`;
    }

    const selLog = logs[khatmaSelectedIso];
    const selDetail = selLog && selLog.pages > 0
      ? `في <strong>${formatArDate(khatmaSelectedIso)}</strong>: قرأت <strong>${toArabicDigits(selLog.pages)}</strong> صفحة من أصل <strong>${toArabicDigits(selLog.target || selLog.pages)}</strong> • المصدر: ${selLog.source === 'paper' ? 'مصحف ورقي' : 'المصحف الإلكتروني'}.`
      : khatmaSelectedIso > today
        ? `في <strong>${formatArDate(khatmaSelectedIso)}</strong>: يوم قادم — خطوة مباركة تنتظرك بإذن الله.`
        : `في <strong>${formatArDate(khatmaSelectedIso)}</strong>: لم يُسجّل ورد في هذا اليوم — لا بأس، يمكنك دائماً المتابعة بهدوء.`;

    const calendarHtml = `
      <div class="khatma-section-card">
        <div class="khatma-cal-nav">
          <button type="button" class="q-btn" id="qkCalPrevBtn">‹ السابق</button>
          <strong>${monthNames[khatmaCalMonth]} ${toArabicDigits(khatmaCalYear)}</strong>
          <button type="button" class="q-btn" id="qkCalNextBtn">التالي ›</button>
        </div>
        <div class="khatma-cal-weekdays">${weekDays.map((d) => `<span>${d}</span>`).join('')}</div>
        <div class="khatma-cal-month-grid">${cellsHtml}</div>
        <div class="khatma-cal-legend">
          <span><i style="background:#10b981;"></i>مكتمل</span>
          <span><i style="background:#e0b04b;"></i>جزئي</span>
          <span><i style="background:var(--text-muted); opacity:0.4;"></i>لم يُقرأ</span>
          <span><i style="background:transparent; border:1px solid var(--border-color);"></i>قادم</span>
        </div>
        <div class="khatma-day-inspector">${selDetail}</div>
      </div>
    `;

    // 3. تعدد الختمات (نشطة / مفتوحة / متوقفة / مؤرشفة)
    const statusMap = { active: 'نشطة', paused: 'متوقفة', completed: 'مكتملة', archived: 'مؤرشفة' };
    const visibleKhatmas = store.khatmas.filter((x) => x.status !== 'archived');
    const multiHtml = `
      <div class="khatma-section-card">
        <div class="khatma-section-head">
          <h4>ختماتي (${toArabicDigits(visibleKhatmas.length)})</h4>
          <button type="button" class="q-btn q-btn-primary" id="qkNewBtn">+ ختمة جديدة</button>
        </div>
        <div class="khatma-list">
          ${visibleKhatmas.length ? visibleKhatmas.map((kh) => {
            const pct = Math.min(100, Math.round(((kh.currentPage || 0) / (kh.totalPages || 604)) * 100));
            return `
              <div class="khatma-list-item ${active && active.id === kh.id ? 'is-active' : ''}">
                <div class="khatma-list-item-top">
                  <strong>${kh.title}</strong>
                  <span class="khatma-status-pill ${kh.type === 'open' ? 'open' : ''}">${statusMap[kh.status] || kh.status} • ${toArabicDigits(pct)}%</span>
                </div>
                <div style="font-size:0.78rem; color:var(--text-muted);">
                  ص ${toArabicDigits(kh.currentPage || 0)} من ٦٠٤ • بدأت ${formatArDate(kh.startDate)}
                </div>
                <div class="khatma-list-actions">
                  ${kh.status !== 'active' && kh.status !== 'completed' ? `<button type="button" class="q-btn q-btn-primary" data-kact="activate" data-kid="${kh.id}">تفعيل</button>` : ''}
                  ${kh.status === 'active' ? `<button type="button" class="q-btn" data-kact="pause" data-kid="${kh.id}">إيقاف مؤقت</button>` : ''}
                  <button type="button" class="q-btn" data-kact="archive" data-kid="${kh.id}">أرشفة</button>
                </div>
              </div>
            `;
          }).join('') : '<div style="font-size:0.84rem; color:var(--text-muted);">لا توجد ختمات حالياً — اضغط «+ ختمة جديدة» للبدء.</div>'}
        </div>
      </div>
    `;

    // 4. التذكيرات الذكية
    const rem = loadReminderPrefs(store);
    const remHtml = `
      <div class="khatma-section-card">
        <div class="khatma-section-head">
          <h4>التذكيرات الذكية</h4>
          <button type="button" class="q-btn ${rem.enabled ? 'q-btn-primary' : ''}" id="qkRemToggleBtn">${rem.enabled ? 'مفعّلة ✓' : 'متوقفة'}</button>
        </div>
        <div class="khatma-stats-pair">
          <div class="khatma-field">
            <label for="qkRemTimeInp">وقت التذكير</label>
            <input type="time" id="qkRemTimeInp" class="q-input" value="${rem.time}" />
          </div>
          <div class="khatma-field">
            <label for="qkRemCountSel">عدد التذكيرات يومياً</label>
            <select id="qkRemCountSel" class="q-select">
              <option value="1" ${rem.countPerDay == 1 ? 'selected' : ''}>مرة واحدة</option>
              <option value="2" ${rem.countPerDay == 2 ? 'selected' : ''}>مرتان</option>
              <option value="3" ${rem.countPerDay == 3 ? 'selected' : ''}>٣ مرات</option>
              <option value="5" ${rem.countPerDay == 5 ? 'selected' : ''}>٥ مرات (بعد الصلوات)</option>
            </select>
          </div>
        </div>
        <div class="khatma-field">
          <label>أيام التذكير</label>
          <div class="khatma-rem-days">
            ${weekDays.map((lbl, idx) => `<button type="button" class="khatma-rem-day-btn ${(rem.days || []).includes(idx) ? 'active' : ''}" data-remday="${idx}">${lbl}</button>`).join('')}
          </div>
        </div>
        <div style="font-size:0.78rem; color:var(--text-muted);">رسالة لطيفة: «دقائق هادئة مع كتاب الله تُنير يومك — افتح وردك حين يناسبك.»</div>
      </div>
    `;

    return `${catchupHtml}${calendarHtml}${multiHtml}${remHtml}`;
  }

  function renderAchievementsTabHtml(store) {
    const st = computeStreakAndStats(store);
    const history = store.completedHistory || [];

    return `
      <div class="khatma-section-card">
        <div class="khatma-section-head">
          <h4>رحلتك في القرآن</h4>
          <span class="khatma-status-pill">${toArabicDigits(st.currentStreak)} أيام متتالية</span>
        </div>
        <div class="khatma-stats-grid-4">
          <div class="khatma-mini-stat">
            <strong>${toArabicDigits(st.longestStreak)}</strong>
            <span>أطول سلسلة التزام</span>
          </div>
          <div class="khatma-mini-stat">
            <strong>${toArabicDigits(st.commitmentDays)}</strong>
            <span>أيام القراءة المسجّلة</span>
          </div>
          <div class="khatma-mini-stat">
            <strong>${toArabicDigits(st.weekPages)}</strong>
            <span>صفحات آخر ٧ أيام</span>
          </div>
          <div class="khatma-mini-stat">
            <strong>${toArabicDigits(st.monthPages)}</strong>
            <span>صفحات هذا الشهر</span>
          </div>
        </div>
        <div class="khatma-stats-pair">
          <div class="khatma-mini-stat">
            <strong>${toArabicDigits(st.completedCount)}</strong>
            <span>الختمات المكتملة</span>
          </div>
          <div class="khatma-mini-stat">
            <strong>${toArabicDigits(st.totalPages)}</strong>
            <span>إجمالي الصفحات المقروءة</span>
          </div>
        </div>
      </div>

      <div class="khatma-section-card">
        <div class="khatma-section-head">
          <h4>سجل الختمات المكتملة وشهادة الإتمام</h4>
        </div>
        ${history.length
          ? history.map((item, idx) => `
              <div class="khatma-history-item">
                <div>
                  <strong>${item.title || 'ختمة القرآن الكريم'}</strong>
                  <div style="font-size:0.78rem; color:var(--text-muted);">من ${formatArDate(item.startDate)} إلى ${formatArDate(item.completedAt)}</div>
                </div>
                <button type="button" class="q-btn q-btn-primary" data-certidx="${idx}">🏆 شهادة الإتمام</button>
              </div>
            `).join('')
          : `<div class="khatma-note-banner good">عند إتمام أول ختمة ستظهر هنا مع شهادة إتمام ذهبية جميلة جاهزة للتحميل والمشاركة.</div>`
        }
      </div>
    `;
  }

  function renderKhatmaView() {
    const el = document.getElementById('qViewKhatma');
    if (!el) return;
    const { store, active } = getActiveKhatma();

    const tabsHtml = `
      <div class="khatma-tabs-bar" role="tablist">
        <button type="button" class="khatma-tab-btn ${khatmaTab === 'home' ? 'active' : ''}" data-ktab="home">ختمتي</button>
        <button type="button" class="khatma-tab-btn ${khatmaTab === 'plan' ? 'active' : ''}" data-ktab="plan">خطتي</button>
        <button type="button" class="khatma-tab-btn ${khatmaTab === 'achievements' ? 'active' : ''}" data-ktab="achievements">إنجازاتي</button>
      </div>
    `;

    let bodyHtml = '';

    if (khatmaTab === 'home') {
      if (!active) {
        bodyHtml = `
          <div class="khatma-empty-card">
            <div style="font-size:2.4rem;">📖</div>
            <h3>ختمتك.. خطوة بخطوة</h3>
            <p>ابدأ ختمة خلال ثوانٍ، وسيحسب لك التطبيق وردك اليومي بدقة ويحفظ موضعك في المصحف بلا ضغط أو تعقيد.</p>
            <button type="button" class="khatma-primary-cta" id="qkNewBtn" style="max-width:260px;">+ ابدأ ختمة جديدة</button>
          </div>
        `;
      } else {
        const m = computeKhatmaMetrics(active);
        const radius = 34;
        const circumference = 2 * Math.PI * radius;
        const dashOffset = circumference * (1 - m.pct / 100);
        const statusLabel = active.type === 'open' ? 'مفتوحة' : 'نشطة';
        const statusCls = active.type === 'open' ? 'open' : '';

        bodyHtml = `
          <div class="khatma-hero-card">
            <div class="khatma-hero-head">
              <h3 class="khatma-hero-title">${active.title}</h3>
              <span class="khatma-status-pill ${statusCls}">${statusLabel}</span>
            </div>

            <div class="khatma-progress-row">
              <div class="khatma-ring-wrap">
                <svg viewBox="0 0 82 82" aria-hidden="true">
                  <circle class="khatma-ring-bg" cx="41" cy="41" r="${radius}"></circle>
                  <circle class="khatma-ring-fg" cx="41" cy="41" r="${radius}" stroke-dasharray="${circumference.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}"></circle>
                </svg>
                <div class="khatma-ring-label">${toArabicDigits(m.pct)}%</div>
              </div>
              <div class="khatma-stats-pair">
                <div class="khatma-mini-stat">
                  <strong>${toArabicDigits(m.readPages)}</strong>
                  <span>صفحة مقروءة</span>
                </div>
                <div class="khatma-mini-stat">
                  <strong>${toArabicDigits(m.remainingPages)}</strong>
                  <span>صفحة متبقية</span>
                </div>
              </div>
            </div>

            <div class="khatma-wird-box">
              <div class="khatma-wird-top">
                <span class="khatma-wird-title">وردك اليومي</span>
                <span class="khatma-wird-nums">${toArabicDigits(m.todayRead)} من ${toArabicDigits(m.todayTarget)} صفحة</span>
              </div>
              <div class="khatma-wird-bar"><div class="khatma-wird-bar-fill" style="width:${m.todayPct}%;"></div></div>
              <div class="khatma-wird-hint">
                <span>${computePrayerSplitText(m.todayTarget)}</span>
                <span>تبدأ من ص ${toArabicDigits(m.nextPageToRead)}</span>
              </div>
            </div>

            <button type="button" class="khatma-primary-cta" id="qkContinueWirdBtn">
              ${m.readPages === 0 ? 'ابدأ القراءة الآن' : 'أكمل وردك'}
            </button>

            <div class="khatma-secondary-row">
              <button type="button" class="khatma-soft-btn" id="qkLogReadingBtn">✓ تسجيل قراءة</button>
              <button type="button" class="khatma-soft-btn" id="qkNewBtn">+ ابدأ ختمة جديدة</button>
            </div>

            ${active.type === 'timed' && m.behindPages > 0
              ? `<div class="khatma-note-banner">بهدوء وبدون ضغط: يتبقى لك ${toArabicDigits(m.behindPages)} صفحة لتكون مع موعد اليوم — يمكنك مراجعة اقتراح التعويض في تبويب «خطتي».</div>`
              : `<div class="khatma-note-banner good">${m.todayRemaining === 0 ? 'ما شاء الله، أتممت ورد اليوم — تقبّل الله منك.' : 'خطوة هادئة ثابتة كل يوم تُتمّ بها القرآن بإذن الله.'}</div>`
            }
          </div>
        `;
      }
    } else if (khatmaTab === 'plan') {
      bodyHtml = renderPlanTabHtml(store, active);
    } else {
      bodyHtml = renderAchievementsTabHtml(store);
    }

    el.innerHTML = `<div class="khatma-shell">${tabsHtml}${bodyHtml}</div>`;

    // ربط التبويبات الثلاثة
    el.querySelectorAll('[data-ktab]').forEach((btn) => {
      btn.onclick = () => {
        khatmaTab = btn.dataset.ktab;
        renderKhatmaView();
      };
    });

    const newBtn = el.querySelector('#qkNewBtn');
    if (newBtn) newBtn.onclick = openNewKhatmaModal;

    const logBtn = el.querySelector('#qkLogReadingBtn');
    if (logBtn && active) logBtn.onclick = () => openLogReadingModal(active);

    const contBtn = el.querySelector('#qkContinueWirdBtn');
    if (contBtn && active) {
      contBtn.onclick = () => {
        const m = computeKhatmaMetrics(active);
        viewMode = 'mushaf';
        isOverlayVisible = false;
        renderLayout();
        const stg = document.getElementById('mushafFullStage');
        if (stg) stg.classList.add('fullscreen-reading');
        const bnav = document.querySelector('.bottom-nav');
        if (bnav) bnav.style.display = 'none';
        loadPage(m.nextPageToRead);
      };
    }

    // ربط اقتراحات التعويض الذكي (بموافقة المستخدم فقط)
    const spreadBtn = el.querySelector('#qkCatchupSpreadBtn');
    if (spreadBtn && active) {
      spreadBtn.onclick = () => {
        const m = computeKhatmaMetrics(active);
        const daysLeft = Math.max(1, m.daysLeft);
        const newTarget = Math.max(1, Math.ceil(m.remainingPages / daysLeft));
        const newTotalDays = Math.max(1, Math.ceil(MUSHAF_TOTAL_PAGES / newTarget));
        active.days = Math.min(active.days, m.dayIndex - 1 + daysLeft);
        active.startDate = addDaysIso(todayIso(), -(m.dayIndex - 1));
        active.rescheduledAt = todayIso();
        // ضبط هدف اليوم الحالي
        const t = todayIso();
        active.dailyLogs = active.dailyLogs || {};
        if (active.dailyLogs[t]) active.dailyLogs[t].target = newTarget;
        saveKhatmaStore(store);
        toast(`تم توزيع المتبقي: ${toArabicDigits(newTarget)} صفحة يومياً (${newTotalDays ? 'بهدوء' : ''}) ✓`);
        renderKhatmaView();
      };
    }

    const extendBtn = el.querySelector('#qkCatchupExtendBtn');
    if (extendBtn && active) {
      extendBtn.onclick = () => {
        const m = computeKhatmaMetrics(active);
        const originalDaily = Math.max(1, Math.ceil(MUSHAF_TOTAL_PAGES / active.days));
        const remainingDaysNeeded = Math.max(1, Math.ceil(m.remainingPages / originalDaily));
        const newTotalDays = (m.dayIndex - 1) + remainingDaysNeeded;
        active.days = newTotalDays;
        active.targetEndDate = addDaysIso(active.startDate, newTotalDays - 1);
        active.title = `ختمة ${toArabicDigits(newTotalDays)} يوماً`;
        saveKhatmaStore(store);
        toast(`تم تمديد الموعد بهدوء إلى ${formatArDate(active.targetEndDate)} ✓`);
        renderKhatmaView();
      };
    }

    // ربط التقويم الشهري
    const calPrev = el.querySelector('#qkCalPrevBtn');
    if (calPrev) calPrev.onclick = () => {
      khatmaCalMonth -= 1;
      if (khatmaCalMonth < 0) { khatmaCalMonth = 11; khatmaCalYear -= 1; }
      renderKhatmaView();
    };
    const calNext = el.querySelector('#qkCalNextBtn');
    if (calNext) calNext.onclick = () => {
      khatmaCalMonth += 1;
      if (khatmaCalMonth > 11) { khatmaCalMonth = 0; khatmaCalYear += 1; }
      renderKhatmaView();
    };
    el.querySelectorAll('[data-caliso]').forEach((btn) => {
      btn.onclick = () => {
        khatmaSelectedIso = btn.dataset.caliso;
        renderKhatmaView();
      };
    });

    // ربط تعدد الختمات
    el.querySelectorAll('[data-kact]').forEach((btn) => {
      btn.onclick = () => {
        const action = btn.dataset.kact;
        const kid = btn.dataset.kid;
        const target = store.khatmas.find((x) => x.id === kid);
        if (!target) return;
        if (action === 'activate') {
          store.khatmas.forEach((x) => { if (x.status === 'active') x.status = 'paused'; });
          target.status = 'active';
          store.activeId = target.id;
          toast(`تم تفعيل ${target.title} ✓`);
        } else if (action === 'pause') {
          target.status = 'paused';
          if (store.activeId === target.id) store.activeId = null;
          toast(`تم إيقاف ${target.title} مؤقتاً`);
        } else if (action === 'archive') {
          target.status = 'archived';
          if (store.activeId === target.id) store.activeId = null;
          toast('تمت أرشفة الختمة');
        }
        saveKhatmaStore(store);
        updateMushafOverlayKhatmaBtn();
        renderKhatmaView();
      };
    });

    // ربط التذكيرات الذكية
    const remToggle = el.querySelector('#qkRemToggleBtn');
    if (remToggle) remToggle.onclick = () => {
      const rem = loadReminderPrefs(store);
      rem.enabled = !rem.enabled;
      store.reminderPrefs = rem;
      saveKhatmaStore(store);
      renderKhatmaView();
      toast(rem.enabled ? 'تم تفعيل التذكيرات ✓' : 'تم إيقاف التذكيرات مؤقتاً');
    };
    const remTimeInp = el.querySelector('#qkRemTimeInp');
    if (remTimeInp) remTimeInp.onchange = () => {
      const rem = loadReminderPrefs(store);
      rem.time = remTimeInp.value || '05:30';
      store.reminderPrefs = rem;
      saveKhatmaStore(store);
      toast('تم حفظ وقت التذكير ✓');
    };
    const remCountSel = el.querySelector('#qkRemCountSel');
    if (remCountSel) remCountSel.onchange = () => {
      const rem = loadReminderPrefs(store);
      rem.countPerDay = Number(remCountSel.value) || 1;
      store.reminderPrefs = rem;
      saveKhatmaStore(store);
    };
    el.querySelectorAll('[data-remday]').forEach((btn) => {
      btn.onclick = () => {
        const dayIdx = Number(btn.dataset.remday);
        const rem = loadReminderPrefs(store);
        const set = new Set(rem.days || []);
        if (set.has(dayIdx)) set.delete(dayIdx);
        else set.add(dayIdx);
        rem.days = Array.from(set).sort((a, b) => a - b);
        store.reminderPrefs = rem;
        saveKhatmaStore(store);
        renderKhatmaView();
      };
    });

    // ربط شهادة الإتمام
    el.querySelectorAll('[data-certidx]').forEach((btn) => {
      btn.onclick = () => {
        const item = (store.completedHistory || [])[Number(btn.dataset.certidx)];
        if (item) openCertificateModal(item);
      };
    });
  }

  function renderMarksView() {
    const el = document.getElementById('qViewMarks');
    if (!el) return;
    const lastBm = readJson(BOOKMARK_KEY, null);
    const bms = readJson(MULTI_BM_KEY, []);
    const favs = readJson(FAVS_KEY, []);
    el.innerHTML = `
      <div class="quran-box-card">
        <h3 style="margin:0 0 0.5rem;">🔖 العلامات والمفضلة</h3>
        ${lastBm ? `<p style="margin:0 0 0.6rem;">آخر موضع قراءة: <strong>صفحة ${lastBm.page}</strong> (${lastBm.surahName || ''}) <button type="button" class="q-btn q-btn-primary" id="qGoLastBm">فتح</button></p>` : '<p style="color:var(--text-muted);">لا توجد علامة محفوظة بعد.</p>'}
        <div style="font-size:0.86rem; color:var(--text-muted);">العلامات المحفوظة: ${bms.length} • الآيات المفضلة: ${favs.length}</div>
      </div>
    `;
    const goLast = document.getElementById('qGoLastBm');
    if (goLast && lastBm) {
      goLast.onclick = () => {
        viewMode = 'mushaf';
        renderLayout();
        loadPage(lastBm.page);
      };
    }
  }

  function bindEvents() {
    container.querySelectorAll('.quran-stab-btn').forEach((b) => {
      b.onclick = () => {
        hideWordPopover();
        viewMode = b.dataset.vmode;
        renderLayout();
        if (viewMode === 'mushaf' && !currentAyahs.length) loadPage(currentPage);
      };
    });

    const searchInp = document.getElementById('qSurahSearch');
    if (searchInp) searchInp.oninput = renderSurahsList;

    container.querySelectorAll('.quran-filter-chip').forEach((c) => {
      c.onclick = () => {
        surahFilter = c.dataset.sfilter;
        renderSurahsList();
      };
    });

    const contBtn = document.getElementById('qContinueLastBtn');
    if (contBtn) {
      contBtn.onclick = () => {
        const bm = readJson(BOOKMARK_KEY, { page: 1 });
        viewMode = 'mushaf';
        renderLayout();
        loadPage(bm.page || 1);
      };
    }

        container.querySelectorAll('[data-qdesk]').forEach((btn) => {
      btn.onclick = () => {
        hideWordPopover();
        const mode = btn.dataset.qdesk;
        window.KonQuran.setMode(mode);
      };
    });

    const backBtn = document.getElementById('qBackToSurahsBtn');
    if (backBtn) backBtn.onclick = () => { hideWordPopover(); viewMode = 'surahs'; renderLayout(); };

    const prevP = document.getElementById('qPrevPBtn');
    if (prevP) prevP.onclick = () => loadPage(currentPage - 1);

    const nextP = document.getElementById('qNextPBtn');
    if (nextP) nextP.onclick = () => loadPage(currentPage + 1);

    const jumpGo = document.getElementById('qJumpPageGo');
    if (jumpGo) jumpGo.onclick = () => loadPage(document.getElementById('qJumpPageNum').value);

    const zIn = document.getElementById('qZoomInBtn');
    if (zIn) zIn.onclick = () => {
      fontSizeRem = Math.min(2.5, fontSizeRem + 0.12);
      const body = document.getElementById('qMushafPagesContent');
      if (body) body.style.fontSize = `${fontSizeRem}rem`;
    };

    const zOut = document.getElementById('qZoomOutBtn');
    if (zOut) zOut.onclick = () => {
      fontSizeRem = Math.max(1.2, fontSizeRem - 0.12);
      const body = document.getElementById('qMushafPagesContent');
      if (body) body.style.fontSize = `${fontSizeRem}rem`;
    };

    const pTog = document.getElementById('qPaperToggleBtn');
    if (pTog) pTog.onclick = () => {
      isPaperMode = !isPaperMode;
      const stg = document.getElementById('mushafFullStage');
      if (stg) stg.classList.toggle('paper-mode', isPaperMode);
    };

    const hideBars = document.getElementById('qHideBarsBtn');
    const stage = document.getElementById('mushafFullStage');
    if (hideBars && stage) {
      hideBars.onclick = (ev) => {
        ev.stopPropagation();
        stage.classList.add('immersion-hidden');
        toast('اضغط على صفحة المصحف لإظهار الأدوات');
      };
      stage.addEventListener('click', () => {
        if (stage.classList.contains('immersion-hidden')) {
          stage.classList.remove('immersion-hidden');
        }
      });

      // تقليب الصفحات بالسحب باللمس يُدار من مستمع واحد فقط أسفل الملف لتفادي التخطي المزدوج
    }

    const bmBtn = document.getElementById('qBookmarkPageBtn');
    if (bmBtn) bmBtn.onclick = () => {
      const bms = readJson(MULTI_BM_KEY, []);
      bms.unshift({ page: currentPage });
      writeJson(MULTI_BM_KEY, bms);
      toast(`تم حفظ علامة على صفحة ${currentPage} 🔖`);
    };

    const wSpeak = document.getElementById('wordBtnSpeak');
    if (wSpeak) wSpeak.onclick = (ev) => {
      ev.stopPropagation();
      if (activeWordInfo) speakWordAudio(activeWordInfo.word, activeWordInfo.ayah);
    };

    const ovTop = document.getElementById('mushafOverlayTop');
    const ovBot = document.getElementById('mushafOverlayBottom');
    const ovExit = document.getElementById('mushafExitOverlayBtn');
    const ovNight = document.getElementById('mushafNightToggleBtn');
    const ovPrev = document.getElementById('mushafOvPrevBtn');
    const ovNext = document.getElementById('mushafOvNextBtn');
    const ovBm = document.getElementById('mushafOvBookmarkBtn');

    function setOverlay(show) {
      isOverlayVisible = show;
      if (ovTop) ovTop.hidden = !show;
      if (ovBot) ovBot.hidden = !show;
    }

    const ovToKhatma = document.getElementById('mushafToKhatmaOverlayBtn');
    if (ovToKhatma) ovToKhatma.onclick = (ev) => {
      ev.stopPropagation();
      hideWordPopover();
      isOverlayVisible = false;
      viewMode = 'khatma';
      const bnav = document.querySelector('.bottom-nav');
      if (bnav) bnav.style.display = '';
      renderLayout();
    };

    if (ovExit) ovExit.onclick = (ev) => {
      ev.stopPropagation();
      hideWordPopover();
      isOverlayVisible = false;
      viewMode = 'surahs';
      const bnav = document.querySelector('.bottom-nav');
      if (bnav) bnav.style.display = '';
      renderLayout();
    };

    if (ovNight) ovNight.onclick = (ev) => {
      ev.stopPropagation();
      isNightReading = !isNightReading;
      try { localStorage.setItem(NIGHT_KEY, isNightReading ? '1' : '0'); } catch {}
      const stg = document.getElementById('mushafFullStage');
      if (stg) {
        stg.classList.toggle('night-reading', isNightReading);
        stg.classList.toggle('paper-mode', !isNightReading);
      }
      ovNight.textContent = isNightReading ? '☀️ ورقي' : '🌙 ليلي';
    };

    if (ovPrev) ovPrev.onclick = (ev) => {
      ev.stopPropagation();
      if (currentPage > 1) {
        lastTurnDir = 'prev';
        loadPage(currentPage - 1);
      }
    };

    if (ovNext) ovNext.onclick = (ev) => {
      ev.stopPropagation();
      if (currentPage < 604) {
        lastTurnDir = 'next';
        loadPage(currentPage + 1);
      }
    };

    const ovConfirm = document.getElementById('mushafOvConfirmBtn');
    if (ovConfirm) ovConfirm.onclick = (ev) => {
      ev.stopPropagation();
      recordKhatmaProgress(currentPage, 'mushaf');
    };

    if (ovBm) ovBm.onclick = (ev) => {
      ev.stopPropagation();
      const bms = readJson(MULTI_BM_KEY, []);
      bms.unshift({ page: currentPage });
      writeJson(MULTI_BM_KEY, bms);
      toast(`تم حفظ علامة على صفحة ${toArabicDigits(currentPage)} 🔖`);
    };

    const fullStageTap = document.getElementById('mushafFullStage');
    if (fullStageTap) {
      fullStageTap.addEventListener('click', (ev) => {
        if (!fullStageTap.classList.contains('fullscreen-reading')) return;
        if (ev.target.closest('.q-word, .q-ayah-num, #wordMiniPopover, #qDetailDrawer, .mushaf-overlay-bar')) return;
        hideWordPopover();
        setOverlay(!isOverlayVisible);
      });
    }

    const wMeaning = document.getElementById('wordBtnMeaning');
    if (wMeaning) wMeaning.onclick = (ev) => {
      ev.stopPropagation();
      const info = activeWordInfo;
      hideWordPopover();
      showWordMeaningDrawer(info);
    };
  }


  let loadedPagesSet = new Set();
  const pageCache = new Map();

  async function fetchPageData(p) {
    if (pageCache.has(p)) return pageCache.get(p);
    const res = await fetch(`https://api.alquran.cloud/v1/page/${p}/quran-uthmani`);
    const json = await res.json();
    if (json.code === 200 && json.data && Array.isArray(json.data.ayahs)) {
      pageCache.set(p, json.data.ayahs);
      return json.data.ayahs;
    }
    return [];
  }

  function buildPageFragmentHtml(pageNum, ayahs) {
    let part = '';
    let prevS = -1;
    ayahs.forEach((ayah) => {
      if (ayah.surah.number !== prevS) {
        if (ayah.numberInSurah === 1) {
          part += `<div class="mushaf-surah-banner">${ayah.surah.name}</div>`;
          if (ayah.surah.number !== 1 && ayah.surah.number !== 9) {
            part += `<div class="mushaf-basmala-line">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>`;
          }
        }
        prevS = ayah.surah.number;
      }
      let txt = ayah.text;
      if (ayah.numberInSurah === 1 && ayah.surah.number !== 1) {
        txt = txt.replace(/^بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ\s*/, '');
      }
      const words = txt.split(/\s+/).filter(Boolean);
      const wHtml = words.map((w) => `<span class="q-word" data-word="${w.replace(/"/g, '&quot;')}">${w}</span>`).join(' ');
      part += `${wHtml} <span class="q-ayah-num" data-ayah-global="${ayah.number}">﴿${toArabicDigits(ayah.numberInSurah)}﴾</span> `;
    });
    return part;
  }

  function attachWordAndAyahListeners(contentEl) {
    contentEl.querySelectorAll('.q-word').forEach((wEl) => {
      wEl.onclick = (ev) => {
        ev.stopPropagation();
        contentEl.querySelectorAll('.q-word.active-word').forEach((el) => el.classList.remove('active-word'));
        wEl.classList.add('active-word');
        const gNum = Number(wEl.nextElementSibling && wEl.nextElementSibling.dataset ? wEl.nextElementSibling.dataset.ayahGlobal : 0);
        const matchedAyah = currentAyahs.find((a) => a.number === gNum) || currentAyahs[0];
        activeWordInfo = { word: wEl.dataset.word, ayah: matchedAyah };
        showWordPopoverNear(wEl, activeWordInfo.word);
      };
    });
    contentEl.querySelectorAll('.q-ayah-num').forEach((aEl) => {
      aEl.onclick = (ev) => {
        ev.stopPropagation();
        hideWordPopover();
        const gNum = Number(aEl.dataset.ayahGlobal);
        const found = currentAyahs.find((a) => a.number === gNum);
        if (found) {
          activeAyahObj = found;
          openAyahDrawer(found);
        }
      };
    });
  }

  const origLoadPage = loadPage;
  loadPage = async function (pageNum) {
    const p = Math.min(604, Math.max(1, parseInt(pageNum, 10) || 1));
    currentPage = p;
    loadedPagesSet = new Set([p]);
    const contentEl = document.getElementById('qMushafPagesContent');
    if (contentEl) contentEl.innerHTML = 'جاري تحميل صفحة المصحف...';
    const ayahs = await fetchPageData(p);
    currentAyahs = ayahs;
    if (ayahs.length && contentEl) {
      const hdrS = document.getElementById('qHeaderSurah');
      if (hdrS) hdrS.textContent = ayahs[0].surah.name;
      const hdrJ = document.getElementById('qHeaderJuz');
      if (hdrJ) hdrJ.textContent = `الجزء ${toArabicDigits(ayahs[0].juz)}`;
      const ftrP = document.getElementById('qFooterPage');
      if (ftrP) ftrP.textContent = `﴿ ${toArabicDigits(p)} ﴾`;
      const ovMeta = document.getElementById('qOverlayMeta');
      if (ovMeta) ovMeta.textContent = `ص ${toArabicDigits(p)} / ٦٠٤`;
      updateMushafOverlayKhatmaBtn();
      writeJson(BOOKMARK_KEY, { page: p, surahName: ayahs[0].surah.name });
      contentEl.classList.remove('page-turn-next', 'page-turn-prev');
      void contentEl.offsetWidth;
      if (lastTurnDir === 'next') contentEl.classList.add('page-turn-next');
      else if (lastTurnDir === 'prev') contentEl.classList.add('page-turn-prev');
      lastTurnDir = '';
      contentEl.innerHTML = buildPageFragmentHtml(p, ayahs);
      contentEl.scrollTop = 0;
      attachWordAndAyahListeners(contentEl);
      if (!overlayHintShown && viewMode === 'mushaf') {
        overlayHintShown = true;
        toast('اضغط على الصفحة لإظهار أو إخفاء الأدوات');
      }
      // تحميل الصفحة التالية مسبقاً في الكاش
      if (p < 604) fetchPageData(p + 1).catch(() => {});
    }
  };

  // تمرير رأسي مستمر بين الصفحات عند السحب للأسفل
  let appendingNext = false;
  container.addEventListener('scroll', async () => {
    const contentEl = document.getElementById('qMushafPagesContent');
    const _stgNow = document.getElementById('mushafFullStage');
    if (!contentEl || viewMode !== 'mushaf' || appendingNext || (_stgNow && _stgNow.classList.contains('fullscreen-reading'))) return;
    if (contentEl.scrollTop + contentEl.clientHeight >= contentEl.scrollHeight - 140) {
      const maxLoaded = Math.max(...Array.from(loadedPagesSet));
      if (maxLoaded < 604) {
        appendingNext = true;
        const nextP = maxLoaded + 1;
        const nextAyahs = await fetchPageData(nextP);
        if (nextAyahs.length && !loadedPagesSet.has(nextP)) {
          loadedPagesSet.add(nextP);
          currentAyahs = currentAyahs.concat(nextAyahs);
          const div = document.createElement('div');
          div.innerHTML = buildPageFragmentHtml(nextP, nextAyahs);
          while (div.firstChild) contentEl.appendChild(div.firstChild);
          attachWordAndAyahListeners(contentEl);
          currentPage = nextP;
          writeJson(BOOKMARK_KEY, { page: nextP, surahName: nextAyahs[0].surah.name });
          if (nextP < 604) fetchPageData(nextP + 1).catch(() => {});
        }
        appendingNext = false;
      }
    }
  }, true);


  // تقليب صفحة المصحف باللمس يميناً ويساراً
  let hStartX = 0, hStartY = 0;
  document.addEventListener('touchstart', (e) => {
    const stg = document.getElementById('mushafFullStage');
    if (!stg || !stg.classList.contains('fullscreen-reading') || !e.touches.length) return;
    hStartX = e.touches[0].clientX;
    hStartY = e.touches[0].clientY;
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    const stg = document.getElementById('mushafFullStage');
    if (!stg || !stg.classList.contains('fullscreen-reading') || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX - hStartX;
    const dy = e.changedTouches[0].clientY - hStartY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx > 0 && currentPage < 604) { lastTurnDir = 'next'; loadPage(currentPage + 1); }
      else if (dx < 0 && currentPage > 1) { lastTurnDir = 'prev'; loadPage(currentPage - 1); }
    }
  }, { passive: true });

  document.addEventListener('click', (ev) => {
    const exitChip = ev.target.closest('#mushafExitChip');
    if (exitChip) {
      const stg = document.getElementById('mushafFullStage');
      if (stg) stg.classList.remove('fullscreen-reading');
      exitChip.hidden = true;
      const bnav = document.querySelector('.bottom-nav');
      if (bnav) bnav.style.display = '';
      viewMode = 'surahs';
      renderLayout();
    }
  });

  document.addEventListener('click', () => hideWordPopover());

  async function initSurahs() {
    try {
      const r = await fetch('https://api.alquran.cloud/v1/surah');
      const j = await r.json();
      if (j.code === 200 && Array.isArray(j.data) && j.data.length === 114) {
        surahs = j.data;
        renderSurahsList();
      }
    } catch {}
  }

  window.KonQuran = {
    setMode(m) {
      if (m === 'mushaf') {
        viewMode = 'mushaf';
        isOverlayVisible = false;
        renderLayout();
        if (!currentAyahs.length) {
          const bm = readJson(BOOKMARK_KEY, { page: 1 });
          loadPage(bm.page || 1);
        }
      } else {
        viewMode = m;
        renderLayout();
      }
    }
  };
  renderLayout();
  initSurahs();
})();