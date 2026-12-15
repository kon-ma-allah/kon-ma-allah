/* قسم التلاوة الذكية (أسلوب ترتيل) — ملف مستقل (tarteel.js) */
(function () {
  const container = document.getElementById('view-tarteel');
  if (!container) return;

  // قائمة مختصرة مدمجة لبداية فورية + تحميل الـ 114 سورة من api.alquran.cloud
  const FALLBACK_SURAHS = [
    { number: 1, name: 'سورة الفاتحة', numberOfAyahs: 7 },
    { number: 112, name: 'سورة الإخلاص', numberOfAyahs: 4 },
    { number: 113, name: 'سورة الفلق', numberOfAyahs: 5 },
    { number: 114, name: 'سورة الناس', numberOfAyahs: 6 }
  ];

  const FALLBACK_FATIHA = [
    { numberInSurah: 1, text: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ' },
    { numberInSurah: 2, text: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ' },
    { numberInSurah: 3, text: 'الرَّحْمَٰنِ الرَّحِيمِ' },
    { numberInSurah: 4, text: 'مَالِكِ يَوْمِ الدِّينِ' },
    { numberInSurah: 5, text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ' },
    { numberInSurah: 6, text: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ' },
    { numberInSurah: 7, text: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ' }
  ];

  const MISTAKES_KEY = 'kon_tarteel_mistakes_v1';
  const SETTINGS_KEY = 'kon_tarteel_settings_v1';

  let settings = loadSettings();
  let mistakesMap = loadMistakes();
  let surahsList = [...FALLBACK_SURAHS];
  let ayahsData = [];
  let flatWords = []; // [{ id, raw, norm, ayahIndex, ayahNum, revealed, mistakeNow }]
  let cursorIndex = 0;
  let sessionCorrect = 0;
  let sessionMistakes = 0;
  let recognition = null;
  let isListening = false;
  let previewAudio = null;
  let activeErrorWord = null;

  function loadSettings() {
    try {
      return {
        surah: 1,
        hideMode: 'all', // all | first | none
        hideNumbers: false,
        ...(JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'))
      };
    } catch {
      return { surah: 1, hideMode: 'all', hideNumbers: false };
    }
  }

  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }

  function loadMistakes() {
    try {
      return JSON.parse(localStorage.getItem(MISTAKES_KEY) || '{}');
    } catch {
      return {};
    }
  }

  function saveMistakes() {
    localStorage.setItem(MISTAKES_KEY, JSON.stringify(mistakesMap));
  }

  function toast(msg) {
    if (window.KonApp && typeof window.KonApp.showToast === 'function') {
      window.KonApp.showToast(msg);
    }
  }

  // تطبيع الكلمة العربية للمقارنة (إزالة التشكيل وتوحيد الألف والهاء)
  function normalizeArabic(str) {
    return String(str || '')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[^\u0621-\u064A]/g, '')
      .trim();
  }

  // بناء واجهة القسم
  container.innerHTML = `
    <div class="tarteel-header">
      <div>
        <h2>🎙️ التلاوة الذكية (أسلوب ترتيل)</h2>
        <p>إخفاء الكلمات، الكشف التدريجي بالصوت، التلميح، ورصد أخطاء الحفظ والتشكيل وسجلها التاريخي</p>
      </div>
      <button type="button" class="back-home-btn" id="tarteelBackHomeBtn">🏠 العودة للرئيسية</button>
    </div>

    <section class="tarteel-toolbar" aria-label="إعدادات السورة والتسميع">
      <div class="tarteel-select-row">
        <div class="field-group">
          <label for="tarteelSurahSelect">اختر السورة للتسميع:</label>
          <select id="tarteelSurahSelect" class="prayer-select"></select>
        </div>
        <div class="field-group">
          <label for="tarteelHideSelect">وضع إخفاء الكلمات:</label>
          <select id="tarteelHideSelect" class="prayer-select">
            <option value="all">إخفاء كامل (اختبار الحفظ)</option>
            <option value="first">إظهار أول كلمة من كل آية</option>
            <option value="none">إظهار كامل (مراجعة)</option>
          </select>
        </div>
        <div class="field-group">
          <label for="tarteelNumToggle">أرقام الآيات:</label>
          <select id="tarteelNumToggle" class="prayer-select">
            <option value="show">إظهار أرقام الآيات</option>
            <option value="hide">إخفاء أرقام الآيات</option>
          </select>
        </div>
      </div>

      <div class="tarteel-toggles-row">
        <div class="tarteel-stats-pills">
          <span id="tarteelProgressPill" class="tarteel-stat-pill">الكلمات: 0 / 0</span>
          <span id="tarteelAccuracyPill" class="tarteel-stat-pill good">الدقة: 100%</span>
        </div>
        <div class="mic-controls">
          <button type="button" id="hintWordBtn" class="small-btn">💡 تلميح كلمة</button>
          <button type="button" id="hintAyahBtn" class="small-btn">📖 كشف الآية الحالية</button>
          <button type="button" id="reportTashkeelBtn" class="small-btn">⚠️ تسجيل خطأ تشكيل</button>
          <button type="button" id="resetTarteelBtn" class="small-btn">↻ إعادة التسميع</button>
        </div>
      </div>
    </section>

    <section class="tarteel-mic-bar" aria-label="التحكم بالصوت">
      <div class="mic-controls">
        <button type="button" id="tarteelMicBtn" class="mic-btn">🎙️ ابدأ التسميع بالصوت</button>
      </div>
      <div id="tarteelTranscriptBox" class="tarteel-transcript-box">
        اضغط «ابدأ التسميع بالصوت» واقرأ بصوت واضح — أو اضغط على أي كلمة مخفية لكشفها يدوياً.
      </div>
    </section>

    <section class="tarteel-mushaf-card" aria-label="لوحة التلاوة">
      <div class="mushaf-surah-banner">
        <h3 id="tarteelSurahTitle">سورة الفاتحة</h3>
      </div>
      <p id="tarteelBasmalah" class="mushaf-basmalah" hidden>بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>
      <div id="tarteelAyahsFlow" class="tarteel-ayahs-flow"></div>
    </section>

    <section class="tarteel-history-card" aria-label="سجل الأخطاء التاريخي">
      <div class="history-head">
        <h3>📌 سجل الأخطاء التاريخي (يتلاشى لونه مع الإتقان)</h3>
        <button type="button" id="clearHistoryBtn" class="small-btn">مسح السجل</button>
      </div>
      <div id="tarteelHistoryList" class="history-list"></div>
    </section>

    <!-- نافذة الخطأ بـ 4 أزرار -->
    <div id="tarteelErrorModal" class="modal" hidden aria-hidden="true" role="dialog" aria-labelledby="tarteelErrorTitle">
      <div class="modal-backdrop" id="tarteelErrorBackdrop"></div>
      <div class="modal-panel">
        <div class="modal-head">
          <h3 id="tarteelErrorTitle">⚠️ تنبيه خطأ في التلاوة</h3>
          <button id="closeTarteelErrorBtn" class="close-btn" type="button" aria-label="إغلاق">✕</button>
        </div>
        <div class="modal-body">
          <div id="errorModalWord" class="error-modal-word">--</div>
          <p id="errorModalMeta" class="error-modal-meta">--</p>
          <div class="error-actions-grid">
            <button type="button" id="errListenBtn" class="prayer-btn prayer-btn-accent">🔊 استماع للنطق الصحيح</button>
            <button type="button" id="errRetryAyahBtn" class="prayer-btn">🔁 إعادة قراءة الآية</button>
            <button type="button" id="errRevealSkipBtn" class="prayer-btn">👁️ إظهار الكلمة وتجاوزها</button>
            <button type="button" id="errSkipBtn" class="prayer-btn">⏭️ تخطي الخطأ</button>
          </div>
        </div>
      </div>
    </div>
  `;

  // مراجع العناصر
  const backHomeBtn = document.getElementById('tarteelBackHomeBtn');
  const surahSelect = document.getElementById('tarteelSurahSelect');
  const hideSelect = document.getElementById('tarteelHideSelect');
  const numToggle = document.getElementById('tarteelNumToggle');
  const progressPill = document.getElementById('tarteelProgressPill');
  const accuracyPill = document.getElementById('tarteelAccuracyPill');
  const hintWordBtn = document.getElementById('hintWordBtn');
  const hintAyahBtn = document.getElementById('hintAyahBtn');
  const reportTashkeelBtn = document.getElementById('reportTashkeelBtn');
  const resetTarteelBtn = document.getElementById('resetTarteelBtn');
  const micBtn = document.getElementById('tarteelMicBtn');
  const transcriptBox = document.getElementById('tarteelTranscriptBox');
  const surahTitleEl = document.getElementById('tarteelSurahTitle');
  const basmalahEl = document.getElementById('tarteelBasmalah');
  const ayahsFlowEl = document.getElementById('tarteelAyahsFlow');
  const historyListEl = document.getElementById('tarteelHistoryList');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');

  // نافذة الخطأ
  const errorModal = document.getElementById('tarteelErrorModal');
  const errorBackdrop = document.getElementById('tarteelErrorBackdrop');
  const closeErrorBtn = document.getElementById('closeTarteelErrorBtn');
  const errorModalWord = document.getElementById('errorModalWord');
  const errorModalMeta = document.getElementById('errorModalMeta');
  const errListenBtn = document.getElementById('errListenBtn');
  const errRetryAyahBtn = document.getElementById('errRetryAyahBtn');
  const errRevealSkipBtn = document.getElementById('errRevealSkipBtn');
  const errSkipBtn = document.getElementById('errSkipBtn');

  backHomeBtn.addEventListener('click', () => {
    stopListening();
    if (window.KonApp && typeof window.KonApp.switchView === 'function') {
      window.KonApp.switchView('home');
    }
  });

  // تحميل قائمة الـ 114 سورة
  async function loadSurahsList() {
    try {
      const res = await fetch('https://api.alquran.cloud/v1/surah');
      if (!res.ok) throw new Error('Network');
      const json = await res.json();
      if (Array.isArray(json.data) && json.data.length === 114) {
        surahsList = json.data;
      }
    } catch {
      surahsList = [...FALLBACK_SURAHS];
    }

    surahSelect.innerHTML = '';
    surahsList.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = String(s.number);
      opt.textContent = `${s.number}. ${s.name} (${s.numberOfAyahs} آية)`;
      surahSelect.appendChild(opt);
    });
    surahSelect.value = String(settings.surah);
  }

  // تحميل آيات السورة المختارة
  async function loadSurah(surahNum) {
    stopListening();
    settings.surah = Number(surahNum);
    saveSettings();

    const meta = surahsList.find((s) => s.number === settings.surah);
    surahTitleEl.textContent = meta ? meta.name : `سورة رقم ${settings.surah}`;
    basmalahEl.hidden = settings.surah === 1 || settings.surah === 9;

    ayahsFlowEl.innerHTML = '<p style="text-align:center;color:var(--text-muted)">جارٍ تحميل الآيات...</p>';

    try {
      const res = await fetch(`https://api.alquran.cloud/v1/surah/${settings.surah}/ar.alafasy`);
      if (!res.ok) throw new Error('Network');
      const json = await res.json();
      ayahsData = json.data.ayahs;
    } catch {
      ayahsData = settings.surah === 1 ? [...FALLBACK_FATIHA] : [...FALLBACK_FATIHA];
      toast('تعذّر الاتصال — تم عرض سورة الفاتحة للتجربة');
    }

    buildWordsModel();
    renderAyahs();
    renderMistakesHistory();
  }

  function buildWordsModel() {
    flatWords = [];
    cursorIndex = 0;
    sessionCorrect = 0;
    sessionMistakes = 0;

    ayahsData.forEach((ayah, aIdx) => {
      let text = ayah.text.trim();
      if (settings.surah !== 1 && settings.surah !== 9 && aIdx === 0) {
        text = text.replace(/^بِسْمِ\s+اللَّهِ\s+الرَّحْمَٰنِ\s+الرَّحِيمِ\s*/u, '');
      }
      const tokens = text.split(/\s+/).filter(Boolean);
      tokens.forEach((w, wIdx) => {
        const key = `${settings.surah}-${ayah.numberInSurah}-${wIdx}`;
        const shouldShowInitially =
          settings.hideMode === 'none' || (settings.hideMode === 'first' && wIdx === 0);

        flatWords.push({
          id: key,
          raw: w,
          norm: normalizeArabic(w),
          ayahIndex: aIdx,
          ayahNum: ayah.numberInSurah,
          audioUrl: ayah.audio || `https://everyayah.com/data/Alafasy_128kbps/${String(settings.surah).padStart(3, '0')}${String(ayah.numberInSurah).padStart(3, '0')}.mp3`,
          revealed: shouldShowInitially,
          mistakeNow: false
        });
      });
    });

    advanceCursorToNextHidden();
  }

  function advanceCursorToNextHidden() {
    while (cursorIndex < flatWords.length && flatWords[cursorIndex].revealed) {
      cursorIndex += 1;
    }
  }

  function getHistoricalClass(wordId) {
    const rec = mistakesMap[wordId];
    if (!rec || rec.score <= 0) return '';
    if (rec.score >= 3) return 'hist-level-3';
    if (rec.score === 2) return 'hist-level-2';
    return 'hist-level-1';
  }

  function recordMistake(wordObj, typeLabel) {
    const prev = mistakesMap[wordObj.id] || { word: wordObj.raw, surah: settings.surah, ayah: wordObj.ayahNum, score: 0, type: typeLabel };
    mistakesMap[wordObj.id] = {
      ...prev,
      score: Math.min(5, (prev.score || 0) + 1),
      type: typeLabel
    };
    saveMistakes();
    sessionMistakes += 1;
    renderMistakesHistory();
  }

  function fadeHistoricalMistake(wordObj) {
    const rec = mistakesMap[wordObj.id];
    if (!rec) return;
    rec.score = Math.max(0, rec.score - 1);
    if (rec.score === 0) {
      delete mistakesMap[wordObj.id];
    }
    saveMistakes();
    renderMistakesHistory();
  }

  function renderAyahs() {
    ayahsFlowEl.innerHTML = '';
    let lastAyahIndex = -1;

    flatWords.forEach((wordObj, idx) => {
      if (wordObj.ayahIndex !== lastAyahIndex && lastAyahIndex !== -1) {
        const prevAyahNum = flatWords[idx - 1].ayahNum;
        const numSpan = document.createElement('span');
        numSpan.className = `t-ayah-num ${settings.hideNumbers ? 'hidden-num' : ''}`;
        numSpan.textContent = String(prevAyahNum);
        ayahsFlowEl.appendChild(numSpan);
      }
      lastAyahIndex = wordObj.ayahIndex;

      const span = document.createElement('span');
      const histCls = getHistoricalClass(wordObj.id);
      const stateCls = wordObj.mistakeNow
        ? 'mistake-now'
        : wordObj.revealed
        ? 'revealed-word'
        : 'hidden-word';
      const targetCls = idx === cursorIndex ? 'current-target' : '';

      span.className = `t-word ${stateCls} ${targetCls} ${histCls}`;
      span.textContent = wordObj.raw;
      span.title = wordObj.revealed ? 'اضغط لتسجيل خطأ أو مراجعة' : 'اضغط لكشف الكلمة';

      span.addEventListener('click', () => {
        if (!wordObj.revealed) {
          wordObj.revealed = true;
          sessionCorrect += 1;
          fadeHistoricalMistake(wordObj);
          advanceCursorToNextHidden();
          renderAyahs();
        } else {
          openErrorModal(wordObj, 'مراجعة كلمة أو تشكيل');
        }
      });

      ayahsFlowEl.appendChild(span);
    });

    if (flatWords.length > 0) {
      const lastNum = flatWords[flatWords.length - 1].ayahNum;
      const numSpan = document.createElement('span');
      numSpan.className = `t-ayah-num ${settings.hideNumbers ? 'hidden-num' : ''}`;
      numSpan.textContent = String(lastNum);
      ayahsFlowEl.appendChild(numSpan);
    }

    updateStatsUI();
  }

  function updateStatsUI() {
    const revealedCount = flatWords.filter((w) => w.revealed).length;
    progressPill.textContent = `الكلمات: ${revealedCount} / ${flatWords.length}`;
    const totalAttempts = sessionCorrect + sessionMistakes;
    const acc = totalAttempts === 0 ? 100 : Math.round((sessionCorrect / totalAttempts) * 100);
    accuracyPill.textContent = `الدقة: ${acc}%`;
  }

  function renderMistakesHistory() {
    const entries = Object.values(mistakesMap);
    historyListEl.innerHTML = '';
    if (entries.length === 0) {
      historyListEl.innerHTML = '<p style="font-size:0.88rem;color:var(--text-muted)">لا توجد أخطاء مسجلة حالياً — بارك اللَّه في حفظك 🌿</p>';
      return;
    }

    entries.forEach((item) => {
      const chip = document.createElement('div');
      chip.className = 'history-chip';
      chip.innerHTML = `
        <span class="word-ar">${item.word}</span>
        <span class="mistake-type">${item.type} (آية ${item.ayah})</span>
      `;
      historyListEl.appendChild(chip);
    });
  }

  // نافذة الخطأ ذات الـ 4 أزرار
  function openErrorModal(wordObj, typeLabel) {
    activeErrorWord = wordObj;
    wordObj.mistakeNow = true;
    recordMistake(wordObj, typeLabel);
    renderAyahs();

    errorModalWord.textContent = wordObj.raw;
    errorModalMeta.textContent = `النوع: ${typeLabel} — الآية رقم ${wordObj.ayahNum}`;
    errorModal.hidden = false;
    errorModal.setAttribute('aria-hidden', 'false');
    closeErrorBtn.focus();
  }

  function closeErrorModal() {
    micBtn.focus();
    errorModal.hidden = true;
    errorModal.setAttribute('aria-hidden', 'true');
  }

  closeErrorBtn.addEventListener('click', closeErrorModal);
  errorBackdrop.addEventListener('click', closeErrorModal);

  errListenBtn.addEventListener('click', () => {
    if (!activeErrorWord) return;
    if (previewAudio) previewAudio.pause();
    previewAudio = new Audio(activeErrorWord.audioUrl);
    previewAudio.play().catch(() => toast('تعذّر تشغيل صوت الآية'));
  });

  errRetryAyahBtn.addEventListener('click', () => {
    if (!activeErrorWord) return;
    const targetAyah = activeErrorWord.ayahIndex;
    flatWords.forEach((w) => {
      if (w.ayahIndex === targetAyah) {
        w.revealed = false;
        w.mistakeNow = false;
      }
    });
    cursorIndex = flatWords.findIndex((w) => w.ayahIndex === targetAyah);
    closeErrorModal();
    renderAyahs();
    toast(`أعد قراءة الآية ${activeErrorWord.ayahNum} الآن 🎙️`);
  });

  errRevealSkipBtn.addEventListener('click', () => {
    if (!activeErrorWord) return;
    activeErrorWord.revealed = true;
    activeErrorWord.mistakeNow = false;
    advanceCursorToNextHidden();
    closeErrorModal();
    renderAyahs();
  });

  errSkipBtn.addEventListener('click', () => {
    if (!activeErrorWord) return;
    activeErrorWord.mistakeNow = false;
    cursorIndex = Math.min(flatWords.length - 1, cursorIndex + 1);
    advanceCursorToNextHidden();
    closeErrorModal();
    renderAyahs();
  });

  // التعرّف الصوتي باللغة العربية
  function processSpokenWords(spokenText) {
    transcriptBox.textContent = `سمعتُ: «${spokenText}»`;
    const spokenTokens = spokenText.split(/\s+/).map(normalizeArabic).filter(Boolean);

    spokenTokens.forEach((token) => {
      if (cursorIndex >= flatWords.length) return;
      const expected = flatWords[cursorIndex];

      // مطابقة الكلمة الحالية أو الكلمة التالية مباشرة
      if (expected.norm === token || (expected.norm.length > 2 && token.includes(expected.norm))) {
        expected.revealed = true;
        expected.mistakeNow = false;
        sessionCorrect += 1;
        fadeHistoricalMistake(expected);
        cursorIndex += 1;
        advanceCursorToNextHidden();
      } else if (cursorIndex + 1 < flatWords.length && flatWords[cursorIndex + 1].norm === token) {
        // تخطى كلمة سهواً -> ننبّهه عليها
        openErrorModal(expected, 'نسيان / تجاوز كلمة');
      }
    });

    renderAyahs();
    if (cursorIndex >= flatWords.length) {
      stopListening();
      toast('ما شاء اللَّه! أتممت تسميع السورة بنجاح 🌟');
    }
  }

  function startListening() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      toast('متصفحك لا يدعم التعرّف الصوتي — استخدم الضغط على الكلمات للتسميع');
      return;
    }

    recognition = new SpeechRec();
    recognition.lang = 'ar-SA';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      const text = last[0].transcript;
      if (last.isFinal || text.trim().length > 0) {
        processSpokenWords(text);
      }
    };

    recognition.onerror = () => {
      stopListening();
      toast('تأكد من السماح للميكروفون بالعمل');
    };

    recognition.onend = () => {
      if (isListening) {
        try { recognition.start(); } catch { stopListening(); }
      }
    };

    recognition.start();
    isListening = true;
    micBtn.classList.add('listening');
    micBtn.textContent = '⏹️ إيقاف الميكروفون';
    transcriptBox.textContent = '🎙️ أستمع إليك الآن... اقرأ بتأنٍّ';
  }

  function stopListening() {
    isListening = false;
    if (recognition) {
      try { recognition.stop(); } catch {}
      recognition = null;
    }
    micBtn.classList.remove('listening');
    micBtn.textContent = '🎙️ ابدأ التسميع بالصوت';
  }

  micBtn.addEventListener('click', () => {
    if (isListening) stopListening();
    else startListening();
  });

  // أزرار التلميح والتحكم
  hintWordBtn.addEventListener('click', () => {
    if (cursorIndex >= flatWords.length) return;
    flatWords[cursorIndex].revealed = true;
    cursorIndex += 1;
    advanceCursorToNextHidden();
    renderAyahs();
  });

  hintAyahBtn.addEventListener('click', () => {
    if (cursorIndex >= flatWords.length) return;
    const currentAyahIdx = flatWords[cursorIndex].ayahIndex;
    flatWords.forEach((w) => {
      if (w.ayahIndex === currentAyahIdx) w.revealed = true;
    });
    advanceCursorToNextHidden();
    renderAyahs();
  });

  reportTashkeelBtn.addEventListener('click', () => {
    const target = flatWords[cursorIndex] || flatWords[flatWords.length - 1];
    if (target) openErrorModal(target, 'خطأ تشكيل / حركة');
  });

  resetTarteelBtn.addEventListener('click', () => {
    buildWordsModel();
    renderAyahs();
    toast('تمت إعادة ضبط التسميع');
  });

  clearHistoryBtn.addEventListener('click', () => {
    mistakesMap = {};
    saveMistakes();
    renderAyahs();
    renderMistakesHistory();
    toast('تم مسح سجل الأخطاء التاريخي');
  });

  surahSelect.addEventListener('change', () => loadSurah(surahSelect.value));
  hideSelect.addEventListener('change', () => {
    settings.hideMode = hideSelect.value;
    saveSettings();
    buildWordsModel();
    renderAyahs();
  });
  numToggle.addEventListener('change', () => {
    settings.hideNumbers = numToggle.value === 'hide';
    saveSettings();
    renderAyahs();
  });

  // التهيئة الأولية
  hideSelect.value = settings.hideMode;
  numToggle.value = settings.hideNumbers ? 'hide' : 'show';
  loadSurahsList().then(() => loadSurah(settings.surah));

  window.KonTarteelModule = {
    onHide: () => stopListening()
  };
})();
