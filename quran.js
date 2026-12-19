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
  let viewMode = 'surahs'; // 'surahs' | 'mushaf' | 'khatma' | 'marks'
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
              <button type="button" id="mushafExitOverlayBtn" class="mushaf-ov-btn">✕ السور</button>
              <span id="qOverlayMeta" class="mushaf-ov-meta">ص ${toArabicDigits(currentPage)} / ٦٠٤</span>
              <button type="button" id="mushafNightToggleBtn" class="mushaf-ov-btn">${isNightReading ? '☀️ ورقي' : '🌙 ليلي'}</button>
            </div>
            <div id="mushafOverlayBottom" class="mushaf-overlay-bar mushaf-overlay-bottom" ${viewMode === 'mushaf' && isOverlayVisible ? '' : 'hidden'}>
              <button type="button" id="mushafOvPrevBtn" class="mushaf-ov-btn">السابق →</button>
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

  function renderKhatmaView() {
    const el = document.getElementById('qViewKhatma');
    if (!el) return;
    const def = {
      days: 30,
      currentPage: 0,
      startDate: new Date().toISOString().slice(0, 10),
      completedKhatmas: 0,
      bestStreak: 0,
      reminderTimes: ['بعد الفجر', 'بعد المغرب'],
      completedDaysList: []
    };
    const k = { ...def, ...readJson(KHATMA_KEY, {}) };
    const totalPages = 604;
    const donePages = Math.max(0, Math.min(totalPages, k.currentPage || 0));
    const pct = Math.min(100, Math.round((donePages / totalPages) * 100));
    const juzDone = Math.floor(donePages / 20);
    const juzRem = Math.max(0, 30 - juzDone);

    const startMs = new Date((k.startDate || def.startDate) + 'T00:00:00').getTime();
    const todayMs = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00').getTime();
    const daysElapsed = Math.max(1, Math.floor((todayMs - startMs) / 86400000) + 1);
    const daysLeft = Math.max(1, (k.days || 30) - daysElapsed + 1);
    const dailyGoal = Math.max(1, Math.ceil(totalPages / Math.max(1, k.days || 30)));
    const expectedDone = Math.min(totalPages, daysElapsed * dailyGoal);
    const estEndDate = new Date(startMs + Math.max(1, k.days || 30) * 86400000).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' });
    const estMinutes = Math.round(donePages * 2);

    const calCells = Array.from({ length: Math.min(30, Math.max(7, k.days || 30)) }, (_, idx) => {
      const dayIdx = idx + 1;
      const isFuture = dayIdx > daysElapsed;
      const isDone = (k.completedDaysList || []).includes(dayIdx) || donePages >= dayIdx * dailyGoal;
      const isPartial = !isFuture && !isDone && donePages > (dayIdx - 1) * dailyGoal;
      const cls = isFuture ? 'future' : (isDone ? 'done' : (isPartial ? 'partial' : ''));
      return `<button type="button" class="khatma-day-cell ${cls}" data-kday="${dayIdx}">يوم ${dayIdx}</button>`;
    }).join('');

    el.innerHTML = `
      <div class="quran-box-card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <h3 style="margin:0;">📖 بطاقة ختمتي الحالية (${k.days} يوماً)</h3>
          <span style="font-weight:800; color:var(--accent);">${pct}% مكتمل</span>
        </div>
        <div class="quran-khatma-bar"><div class="quran-khatma-fill" style="width:${pct}%;"></div></div>
        <div class="khatma-grid-2" style="font-size:0.84rem; color:var(--text-muted);">
          <div>الأجزاء المقروءة: <strong>${juzDone} جزء</strong> • المتبقية: <strong>${juzRem} جزء</strong></div>
          <div>أيام البدء: <strong>${daysElapsed} يوم</strong> • المتوقع: <strong>${estEndDate}</strong></div>
        </div>
        ${donePages < expectedDone ? `<p style="margin:0.25rem 0 0; font-size:0.82rem; color:#f59e0b;">تنبيه لطيف: أنت خلف الجدول المتوقع بـ ${expectedDone - donePages} صفحة — يمكنك تعويضها بهدوء.</p>` : '<p style="margin:0.25rem 0 0; font-size:0.82rem; color:#10b981;">ما شاء الله، أنت ملتزم بجدول ختمتك.</p>'}
      </div>

      <div class="quran-box-card">
        <h3 style="margin:0 0 0.4rem;">🌿 الورد اليومي</h3>
        <p style="margin:0 0 0.5rem; font-size:0.86rem; color:var(--text-muted);">المطلوب اليوم: <strong>${dailyGoal} صفحة</strong> • المنجز حتى الآن: <strong>${donePages} / ${totalPages} صفحة</strong></p>
        <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
          <button type="button" class="q-btn q-btn-primary" id="qkStartReadBtn">ابدأ القراءة</button>
          <button type="button" class="q-btn" id="qkMarkTodayDone">+إتمام ورد اليوم (${dailyGoal} ص)</button>
        </div>
      </div>

      <div class="quran-box-card">
        <h3 style="margin:0 0 0.5rem;">➕ إنشاء ختمة جديدة</h3>
        <div style="display:flex; gap:0.4rem; flex-wrap:wrap; margin-bottom:0.55rem;">
          <button type="button" class="q-btn ${k.days == 30 ? 'q-btn-primary' : ''}" data-newdays="30">30 يوماً</button>
          <button type="button" class="q-btn ${k.days == 60 ? 'q-btn-primary' : ''}" data-newdays="60">60 يوماً</button>
          <button type="button" class="q-btn ${k.days == 90 ? 'q-btn-primary' : ''}" data-newdays="90">90 يوماً</button>
          <input type="number" id="qkCustomDaysInp" class="q-input" min="1" max="365" value="${k.days}" placeholder="مدة مخصصة" style="width:86px;" />
          <input type="number" id="qkDailyPagesInp" class="q-input" min="1" max="100" value="${dailyGoal}" placeholder="صفحات/يوم" style="width:92px;" />
          <button type="button" class="q-btn q-btn-primary" id="qkCreatePlanBtn">حفظ الخطة</button>
        </div>
      </div>

      <div class="quran-box-card">
        <h3 style="margin:0 0 0.35rem;">🗓️ تقويم متابعة الختمة</h3>
        <div style="font-size:0.78rem; color:var(--text-muted); margin-bottom:0.4rem;">مكتمل • متبقي • مستقبلي</div>
        <div class="khatma-cal-grid">${calCells}</div>
        <div id="qkDayDetailBox" style="margin-top:0.55rem; font-size:0.84rem; color:var(--accent);"></div>
      </div>

      <div class="quran-box-card">
        <h3 style="margin:0 0 0.45rem;">🏆 إنجازاتي والتذكيرات</h3>
        <div style="font-size:0.85rem; color:var(--text-muted); line-height:1.8;">
          <div>الختمات المكتملة: <strong>${k.completedKhatmas || 0}</strong> • الأجزاء المقروءة: <strong>${juzDone}</strong> • وقت القراءة التقديري: <strong>${estMinutes} دقيقة</strong> • أطول التزام: <strong>${Math.max(k.bestStreak || 0, (k.completedDaysList || []).length)} أيام</strong></div>
          <div>أوقات التذكير المفعّلة: <strong>${(k.reminderTimes || []).join(' • ')}</strong></div>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-newdays]').forEach((btn) => {
      btn.onclick = () => {
        k.days = Number(btn.dataset.newdays) || 30;
        k.startDate = new Date().toISOString().slice(0, 10);
        writeJson(KHATMA_KEY, k);
        renderKhatmaView();
        toast(`تم اختيار ختمة ${k.days} يوماً ✓`);
      };
    });

    document.getElementById('qkCreatePlanBtn').onclick = () => {
      const pagesPerDay = Math.max(1, parseInt(document.getElementById('qkDailyPagesInp').value, 10) || 20);
      const customDays = parseInt(document.getElementById('qkCustomDaysInp').value, 10);
      k.days = customDays && customDays > 0 ? customDays : Math.max(1, Math.ceil(604 / pagesPerDay));
      k.startDate = new Date().toISOString().slice(0, 10);
      writeJson(KHATMA_KEY, k);
      renderKhatmaView();
      toast(`تم حساب الورد: ~${Math.ceil(604 / k.days)} صفحة يومياً ✓`);
    };

    document.getElementById('qkStartReadBtn').onclick = () => {
      viewMode = 'mushaf';
      renderLayout();
      const stg = document.getElementById('mushafFullStage');
      if (stg) stg.classList.add('fullscreen-reading');
      const bnav = document.querySelector('.bottom-nav');
      if (bnav) bnav.style.display = 'none';
      loadPage(Math.max(1, k.currentPage || 1));
    };

    document.getElementById('qkMarkTodayDone').onclick = () => {
      k.currentPage = Math.min(604, (k.currentPage || 0) + dailyGoal);
      k.completedDaysList = Array.from(new Set([...(k.completedDaysList || []), daysElapsed]));
      k.bestStreak = Math.max(k.bestStreak || 0, k.completedDaysList.length);
      if (k.currentPage >= 604) {
        k.completedKhatmas = (k.completedKhatmas || 0) + 1;
        k.currentPage = 0;
        toast('مبارك إتمام الختمة ✓');
      } else {
        toast('تم تسجيل ورد اليوم بنجاح ✓');
      }
      writeJson(KHATMA_KEY, k);
      renderKhatmaView();
    };

    el.querySelectorAll('[data-kday]').forEach((cell) => {
      cell.onclick = () => {
        const dNum = Number(cell.dataset.kday);
        const det = document.getElementById('qkDayDetailBox');
        if (det) det.textContent = `تفاصيل اليوم ${dNum}: ورد التلاوة المقرر ضمن خطة ${k.days} يوماً (${dailyGoal} صفحة/يوم).`;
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
      if (dx < 0 && currentPage < 604) { lastTurnDir = 'next'; loadPage(currentPage + 1); }
      else if (dx > 0 && currentPage > 1) { lastTurnDir = 'prev'; loadPage(currentPage - 1); }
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