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
  let isPaperMode = false;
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
            <div class="mushaf-full-stage ${isPaperMode ? 'paper-mode' : ''}" id="mushafFullStage">
              <div class="mushaf-floating-toolbar" id="mushafToolbar">
                <div style="display:flex; gap:0.35rem; align-items:center; flex-wrap:wrap;">
                  <span id="qHeaderSurah" style="font-weight:800; color:var(--accent);">سورة الفاتحة</span>
                  <span id="qHeaderJuz" style="font-size:0.82rem; color:var(--text-muted);">• الجزء 1</span>
                  <span id="qHeaderPage" style="font-size:0.82rem; font-weight:700;">• ص ${currentPage} / 604</span>
                </div>
                <div style="display:flex; gap:0.35rem; align-items:center; flex-wrap:wrap;">
                  <input type="number" id="qJumpPageNum" class="q-input" min="1" max="604" value="${currentPage}" style="width:68px;" />
                  <button type="button" class="q-btn" id="qJumpPageGo">انتقال</button>
                  <button type="button" class="q-btn" id="qZoomOutBtn">A-</button>
                  <button type="button" class="q-btn" id="qZoomInBtn">A+</button>
                  <button type="button" class="q-btn" id="qPaperToggleBtn">إضاءة</button>
                  <button type="button" class="q-btn" id="qHideBarsBtn">إخفاء</button>
                </div>
              </div>

              <div id="qMushafPagesContent" class="mushaf-full-text" style="font-size:${fontSizeRem}rem; line-height:2.22; max-height:74vh; overflow-y:auto; -webkit-overflow-scrolling:touch;">جاري تحميل صفحة المصحف...</div>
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
    renderLayout();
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
      planTitle: 'ختمة 30 يوماً'
    };
    const k = { ...def, ...readJson(KHATMA_KEY, {}) };
    const total = 604;
    const pct = Math.min(100, Math.round(((k.currentPage || 0) / total) * 100));
    const plan = buildDetailedSchedule(k);

    el.innerHTML = `
      <div class="quran-box-card">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <h3 style="margin:0;">📅 خطط الختمة (${k.planTitle || `ختمة ${k.days} يوماً`})</h3>
          <span style="font-weight:800; color:var(--accent);">${pct}% مكتمل</span>
        </div>
        <p style="margin:0.35rem 0 0; font-size:0.86rem; color:var(--text-muted);">
          المدة: ${k.days} يوماً • المعدل اليومي: ~${plan.perDay} صفحة • المنجز: ${k.currentPage || 0} من 604 صفحة
        </p>
        <div class="quran-khatma-bar"><div class="quran-khatma-fill" style="width:${pct}%;"></div></div>

        <div style="display:flex; gap:0.4rem; flex-wrap:wrap; margin:0.65rem 0;">
          <button type="button" class="q-btn ${k.days == 7 ? 'q-btn-primary' : ''}" data-preset="7">7 أيام (~86 ص/يوم)</button>
          <button type="button" class="q-btn ${k.days == 15 ? 'q-btn-primary' : ''}" data-preset="15">15 يوماً (~41 ص/يوم)</button>
          <button type="button" class="q-btn ${k.days == 30 ? 'q-btn-primary' : ''}" data-preset="30">30 يوماً (~21 ص/يوم)</button>
          <button type="button" class="q-btn ${k.days == 60 ? 'q-btn-primary' : ''}" data-preset="60">60 يوماً (~11 ص/يوم)</button>
        </div>

        <div style="display:flex; gap:0.45rem; flex-wrap:wrap; align-items:center; margin-top:0.55rem;">
          <button type="button" class="q-btn q-btn-primary" id="qkAdd1">+1 صفحة</button>
          <button type="button" class="q-btn" id="qkAddDay">+ورد اليوم (${plan.perDay})</button>
          <label style="font-size:0.82rem; display:inline-flex; align-items:center; gap:0.3rem;">
            مدة مخصصة (أيام):
            <input type="number" id="qkCustomDays" class="q-input" min="1" max="365" value="${k.days}" style="width:72px;" />
          </label>
          <button type="button" class="q-btn q-btn-primary" id="qkApplyCustom">تطبيق الخطة</button>
          <button type="button" class="q-btn" id="qkDownloadPlanBtn">⬇️ تنزيل الخطة</button>
        </div>

        <div class="khatma-protocol-box">
          <strong>🌿 إرشاد يومي للثبات:</strong>
          <div>• وزّع وردك على أوقات الصلاة اليومية حتى يسهل إتمامه بخشوع دون إرهاق.</div>
          <div>• راجع ورد اليوم السابق قبل البدء بالورد الجديد لترسيخ التلاوة والربط.</div>
        </div>
      </div>
    `;

    el.querySelectorAll('[data-preset]').forEach((btn) => {
      btn.onclick = () => {
        const dN = Number(btn.dataset.preset) || 30;
        k.days = dN;
        k.planTitle = `ختمة ${dN} يوماً`;
        writeJson(KHATMA_KEY, k);
        renderKhatmaView();
      };
    });

    document.getElementById('qkApplyCustom').onclick = () => {
      const dN = Math.max(1, Math.min(365, parseInt(document.getElementById('qkCustomDays').value, 10) || 30));
      k.days = dN;
      k.planTitle = `ختمة ${dN} يوماً`;
      writeJson(KHATMA_KEY, k);
      renderKhatmaView();
      toast('تم تحديث خطة الختمة بنجاح ✓');
    };

    document.getElementById('qkAdd1').onclick = () => {
      k.currentPage = Math.min(604, (k.currentPage || 0) + 1);
      writeJson(KHATMA_KEY, k);
      renderKhatmaView();
    };
    document.getElementById('qkAddDay').onclick = () => {
      k.currentPage = Math.min(604, (k.currentPage || 0) + plan.perDay);
      writeJson(KHATMA_KEY, k);
      renderKhatmaView();
    };

    document.getElementById('qkDownloadPlanBtn').onclick = () => {
      const startDt = new Date();
      const fmtFullDate = (offset) => {
        const d = new Date(startDt.getTime() + offset * 86400000);
        return d.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
      };

      const htmlDoc = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<title>خطة الختمة (${k.days} يوماً) — كن مع اللَّه</title>
<style>
  body { font-family: 'Cairo', 'Amiri', Arial, sans-serif; background: #f4f7f5; color: #16261e; margin: 0; padding: 26px; line-height: 1.75; }
  .page { max-width: 920px; margin: 0 auto; background: #ffffff; border-radius: 18px; padding: 30px 34px; box-shadow: 0 10px 30px rgba(0,0,0,0.06); border-top: 7px solid #14532d; }
  .header-title { color: #14532d; font-size: 27px; font-weight: 800; margin: 0 0 8px; }
  .header-sub { color: #475569; font-size: 14px; margin: 0 0 22px; }
  .sec-title { color: #14532d; font-size: 19px; font-weight: 800; margin: 24px 0 10px; padding-bottom: 6px; border-bottom: 2px solid #bbf7d0; }
  .cards-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 18px; }
  .info-card { background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 12px 14px; font-size: 13.5px; }
  .info-card strong { display: block; color: #14532d; margin-bottom: 4px; font-size: 14.5px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13.5px; }
  th { background: #14532d; color: #ffffff; padding: 10px 12px; text-align: right; font-weight: 700; }
  td { padding: 9px 12px; border-bottom: 1px solid #e2e8f0; }
  tr:nth-child(even) td { background: #f8fafc; }
  .proto-box { margin-top: 22px; background: #fffbeb; border-right: 4px solid #d97706; border-radius: 10px; padding: 14px 18px; }
  .proto-box h3 { margin: 0 0 8px; color: #92400e; font-size: 16px; }
  .proto-box p { margin: 4px 0; font-size: 13.5px; }
  .footer-note { margin-top: 22px; text-align: center; color: #64748b; font-size: 12.5px; }
</style>
</head>
<body>
  <div class="page">
    <h1 class="header-title">خطة الختمة (${k.days} يوماً) — كن مع اللَّه</h1>
    <p class="header-sub">توزيع منظم لختم المصحف الشريف بمعدل تقديري ~${plan.perDay} صفحة يومياً مع متابعة المراجعة والربط.</p>

    <h2 class="sec-title">نظرة عامة على الخطة</h2>
    <div class="cards-3">
      <div class="info-card"><strong>مدة الخطة</strong>${k.days} يوماً متتالياً</div>
      <div class="info-card"><strong>الورد اليومي</strong>حوالي ${plan.perDay} صفحة يومياً</div>
      <div class="info-card"><strong>إجمالي المقرر</strong>إتمام المصحف الكامل (30 جزءاً)</div>
    </div>

    <h2 class="sec-title">الجدول اليومي للتلاوة والمراجعة</h2>
    <table>
      <thead>
        <tr>
          <th>اليوم</th>
          <th>التاريخ</th>
          <th>محتوى التلاوة المقرر</th>
          <th>ورد المراجعة والربط</th>
        </tr>
      </thead>
      <tbody>
        ${plan.rows.map((r, idx) => `
          <tr>
            <td><strong>اليوم ${r.day}</strong></td>
            <td>${fmtFullDate(idx)}</td>
            <td>${r.contentLabel}</td>
            <td>${r.reviewLabel}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="proto-box">
      <h3>البروتوكول اليومي للثبات</h3>
      <p>1. قسّم وردك اليومي على فترتين (مثلاً بعد الفجر وبعد العصر أو المغرب) لتجنب التداخل وسهولة الإتمام.</p>
      <p>2. استمع للورد من قارئ متقن مع متابعة النظر لضبط التشكيل ومواضع الوقف.</p>
      <p>3. راجع ورد اليوم السابق قبل البدء بالورد الجديد واربط نهاية كل مقطع بأول آية مما يليه.</p>
    </div>

    <div class="footer-note">كن مع اللَّه | ترَ اللَّه معك</div>
  </div>
</body>
</html>`;
      const blob = new Blob([htmlDoc], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `khatma-plan-${k.days}-days.html`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      toast('تم تنزيل ملف خطة الختمة بنفس التنسيق المنظم ✓');
    };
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

      // تقليب الصفحات بالسحب باللمس
      let sx = 0, sy = 0;
      stage.addEventListener('touchstart', (e) => {
        if (!e.touches || !e.touches.length) return;
        sx = e.touches[0].clientX;
        sy = e.touches[0].clientY;
      }, { passive: true });
      stage.addEventListener('touchend', (e) => {
        if (!e.changedTouches || !e.changedTouches.length) return;
        const dx = e.changedTouches[0].clientX - sx;
        const dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          if (dx < 0) loadPage(currentPage + 1);
          else loadPage(currentPage - 1);
        }
      }, { passive: true });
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
    let part = `<div class="mushaf-page-header" data-page-anchor="${pageNum}"><span>${ayahs[0] ? ayahs[0].surah.name : ''}</span><span>الجزء ${ayahs[0] ? ayahs[0].juz : 1}</span><span>صفحة ${pageNum} / 604</span></div>`;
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
      part += `${wHtml} <span class="q-ayah-num" data-ayah-global="${ayah.number}">﴿${ayah.numberInSurah}﴾</span> `;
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
      if (hdrJ) hdrJ.textContent = `• الجزء ${ayahs[0].juz}`;
      const hdrP = document.getElementById('qHeaderPage');
      if (hdrP) hdrP.textContent = `• ص ${p} / 604`;
      writeJson(BOOKMARK_KEY, { page: p, surahName: ayahs[0].surah.name });
      contentEl.innerHTML = buildPageFragmentHtml(p, ayahs);
      contentEl.scrollTop = 0;
      attachWordAndAyahListeners(contentEl);
      // تحميل الصفحة التالية مسبقاً في الكاش
      if (p < 604) fetchPageData(p + 1).catch(() => {});
    }
  };

  // تمرير رأسي مستمر بين الصفحات عند السحب للأسفل
  let appendingNext = false;
  container.addEventListener('scroll', async () => {
    const contentEl = document.getElementById('qMushafPagesContent');
    if (!contentEl || viewMode !== 'mushaf' || appendingNext) return;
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