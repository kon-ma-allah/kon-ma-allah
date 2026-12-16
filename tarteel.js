/* قسم التلاوة الذكية — ملف مستقل (tarteel.js) */
(function () {
  const container = document.getElementById('view-tarteel');
  if (!container) return;

  const TOTAL_MUSHAF_PAGES = 604;
  const MISTAKES_KEY = 'kon_tarteel_mistakes_v1';

  let mistakesMap = loadMistakes();
  let ayahsData = [];
  let flatWords = [];
  let currentPage = 1;
  let cursorIndex = 0;
  let isDetected = false;
  let isSearchingMatch = false;
  let recognition = null;
  let isListening = false;
  let previewAudio = null;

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

  function normalizeArabic(str) {
    return String(str || '')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/[ؤئء]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[^\u0621-\u064A]/g, '')
      .trim();
  }

  // مسافة ليفنشتاين للمقارنة المرنة (عدم التدقيق الزائد في النطق)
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

  function isFuzzyMatch(expectedNorm, spokenNorm) {
    if (!expectedNorm || !spokenNorm) return false;
    if (expectedNorm === spokenNorm) return true;
    // تجاهل الألف الوسطى للرسم العثماني (مثل العلمين / العالمين)
    const stripAlef = (s) => s.replace(/ا/g, '');
    if (stripAlef(expectedNorm) === stripAlef(spokenNorm)) return true;
    if (expectedNorm.includes(spokenNorm) || spokenNorm.includes(expectedNorm)) {
      if (Math.min(expectedNorm.length, spokenNorm.length) >= 2) return true;
    }
    const maxLen = Math.max(expectedNorm.length, spokenNorm.length);
    const dist = editDistance(expectedNorm, spokenNorm);
    const similarity = 1 - dist / maxLen;
    return similarity >= 0.55 || (maxLen <= 4 && dist <= 2);
  }

  // صوت إشعار تنبيهي بسيط ولطيف عند الخطأ
  function playErrorBeep() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.18);
      gain.gain.setValueAtTime(0.18, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.22);
    } catch {
      // ignore
    }
  }

  // بناء الواجهة البسيطة والمركّزة
  container.innerHTML = `
    <div class="tarteel-header">
      <div>
        <h2>🎙️ التلاوة الذكية</h2>
        <p>ابدأ القراءة من أي سورة أو آية، وسيتعرف التطبيق عليها تلقائياً ويُظهر الآيات مع صوتك</p>
      </div>
      <button type="button" class="back-home-btn" id="tarteelBackHomeBtn">🏠 العودة للرئيسية</button>
    </div>

    <section class="tarteel-center-hero" aria-label="بدء التلاوة الذكية">
      <button type="button" id="tarteelStartBtn" class="tarteel-start-btn">🎙️ ابدأ التلاوة</button>
      <div id="tarteelDetectedPill" class="tarteel-detected-pill" hidden></div>
      <p id="tarteelStatusLine" class="tarteel-status-line">
        اضغط على «ابدأ التلاوة» واقرأ ما تيسّر من القرآن الكريم ليتم تحديد السورة والآية تلقائياً.
      </p>
    </section>

    <section id="tarteelMushafCard" class="tarteel-mushaf-card" hidden aria-label="صفحة المصحف">
      <div class="mushaf-page-nav">
        <div class="page-nav-group">
          <button type="button" id="prevPageBtn" class="small-btn">➡️ الصفحة السابقة</button>
          <button type="button" id="nextPageBtn" class="small-btn">الصفحة التالية ⬅️</button>
        </div>
        <span id="pageMetaBadge" class="page-meta-badge">صفحة 1 من 604</span>
        <button type="button" id="hintWordBtn" class="small-btn">💡 تلميح كلمة</button>
      </div>

      <div id="mushafPageContent">
        <div id="tarteelAyahsFlow" class="tarteel-ayahs-flow"></div>
      </div>

      <div class="mushaf-bottom-pager">
        <button type="button" id="prevPageBottomBtn" class="small-btn">➡️ السابقة</button>
        <span id="bottomPageIndicator" style="font-size:0.84rem;color:var(--text-muted);font-weight:700;">صفحة 1 / 604</span>
        <button type="button" id="nextPageBottomBtn" class="small-btn">التالية ⬅️</button>
      </div>
    </section>

    <section class="tarteel-history-card" aria-label="سجل الأخطاء">
      <div class="history-head">
        <h3>📌 سجل الأخطاء (اضغط على أي كلمة لسماع النطق الصحيح)</h3>
        <button type="button" id="clearHistoryBtn" class="small-btn">مسح السجل</button>
      </div>
      <div id="tarteelHistoryList" class="history-list"></div>
    </section>
  `;

  const backHomeBtn = document.getElementById('tarteelBackHomeBtn');
  const startBtn = document.getElementById('tarteelStartBtn');
  const detectedPill = document.getElementById('tarteelDetectedPill');
  const statusLine = document.getElementById('tarteelStatusLine');
  const mushafCard = document.getElementById('tarteelMushafCard');
  const mushafPageContent = document.getElementById('mushafPageContent');
  const ayahsFlowEl = document.getElementById('tarteelAyahsFlow');
  const pageMetaBadge = document.getElementById('pageMetaBadge');
  const bottomPageIndicator = document.getElementById('bottomPageIndicator');
  const prevPageBtn = document.getElementById('prevPageBtn');
  const nextPageBtn = document.getElementById('nextPageBtn');
  const prevPageBottomBtn = document.getElementById('prevPageBottomBtn');
  const nextPageBottomBtn = document.getElementById('nextPageBottomBtn');
  const hintWordBtn = document.getElementById('hintWordBtn');
  const historyListEl = document.getElementById('tarteelHistoryList');
  const clearHistoryBtn = document.getElementById('clearHistoryBtn');

  backHomeBtn.addEventListener('click', () => {
    stopListening();
    if (window.KonApp && typeof window.KonApp.switchView === 'function') {
      window.KonApp.switchView('home');
    }
  });

  // التعرّف التلقائي على السورة والآية من تلاوة المستخدم
  async function autoDetectSurahAndAyah(spokenText) {
    if (isSearchingMatch) return;
    const cleanTokens = spokenText
      .trim()
      .split(/\s+/)
      .map((w) => w.replace(/[^\u0621-\u064A]/g, ''))
      .filter((w) => w.length >= 2);

    if (cleanTokens.length < 2) return;
    const query = cleanTokens.slice(0, 4).join(' ');

    isSearchingMatch = true;
    statusLine.textContent = `جارٍ التعرّف على السورة والآية من: «${query}»...`;

    try {
      const res = await fetch(`https://api.alquran.cloud/v1/search/${encodeURIComponent(query)}/all/quran-simple-clean`);
      if (!res.ok) throw new Error('Search error');
      const json = await res.json();
      const matches = json.data && json.data.matches ? json.data.matches : [];

      if (matches.length > 0) {
        const match = matches[0];
        const ayahRes = await fetch(`https://api.alquran.cloud/v1/ayah/${match.surah.number}:${match.numberInSurah}`);
        const ayahJson = await ayahRes.json();
        const pageNum = ayahJson.data && ayahJson.data.page ? ayahJson.data.page : 1;

        isDetected = true;
        detectedPill.textContent = `📖 ${match.surah.name} • آية ${match.numberInSurah}`;
        detectedPill.hidden = false;
        statusLine.textContent = `سمعتُ: «${spokenText}»`;

        await loadPage(pageNum, match.surah.number, match.numberInSurah, cleanTokens);
      } else {
        statusLine.textContent = `سمعتُ: «${spokenText}» — واصل القراءة لتحديد السورة والآية بدقة...`;
      }
    } catch {
      statusLine.textContent = 'تأكد من الاتصال بالإنترنت للتعرّف التلقائي على السورة والآية.';
    } finally {
      isSearchingMatch = false;
    }
  }

  async function loadPage(pageNum, targetSurah = null, targetAyah = null, initialTokens = []) {
    const clamped = Math.max(1, Math.min(TOTAL_MUSHAF_PAGES, Number(pageNum) || 1));
    currentPage = clamped;

    mushafCard.hidden = false;
    bottomPageIndicator.textContent = `صفحة ${clamped} / ${TOTAL_MUSHAF_PAGES}`;
    prevPageBtn.disabled = clamped <= 1;
    prevPageBottomBtn.disabled = clamped <= 1;
    nextPageBtn.disabled = clamped >= TOTAL_MUSHAF_PAGES;
    nextPageBottomBtn.disabled = clamped >= TOTAL_MUSHAF_PAGES;

    mushafPageContent.classList.remove('mushaf-page-flip');
    void mushafPageContent.offsetWidth;
    mushafPageContent.classList.add('mushaf-page-flip');

    try {
      const res = await fetch(`https://api.alquran.cloud/v1/page/${clamped}/ar.alafasy`);
      if (!res.ok) throw new Error('Network');
      const json = await res.json();
      ayahsData = json.data.ayahs;
      const juzNum = ayahsData[0] ? ayahsData[0].juz : 1;
      pageMetaBadge.textContent = `صفحة ${clamped} من ${TOTAL_MUSHAF_PAGES} • الجزء ${juzNum}`;
    } catch {
      toast('تعذّر تحميل صفحة المصحف');
      return;
    }

    buildWordsModel(targetSurah, targetAyah, initialTokens);
    renderPageAyahs();
  }

  function buildWordsModel(targetSurah, targetAyah, initialTokens) {
    flatWords = [];
    cursorIndex = 0;

    ayahsData.forEach((ayah, aIdx) => {
      const surahNum = ayah.surah ? ayah.surah.number : 1;
      let text = ayah.text.trim();
      if (surahNum !== 1 && surahNum !== 9 && ayah.numberInSurah === 1) {
        text = text.replace(/^بِسْمِ\s+اللَّهِ\s+الرَّحْمَٰنِ\s+الرَّحِيمِ\s*/u, '');
      }
      const tokens = text.split(/\s+/).filter(Boolean);
      const isBeforeTarget =
        targetSurah !== null &&
        targetAyah !== null &&
        (surahNum < targetSurah || (surahNum === targetSurah && ayah.numberInSurah < targetAyah));

      tokens.forEach((w, wIdx) => {
        flatWords.push({
          id: `${surahNum}-${ayah.numberInSurah}-${wIdx}`,
          raw: w,
          norm: normalizeArabic(w),
          surahNum,
          surahName: ayah.surah ? ayah.surah.name : '',
          ayahIndex: aIdx,
          ayahNum: ayah.numberInSurah,
          audioUrl: ayah.audio || `https://everyayah.com/data/Alafasy_128kbps/${String(surahNum).padStart(3, '0')}${String(ayah.numberInSurah).padStart(3, '0')}.mp3`,
          revealed: isBeforeTarget,
          mistakeNow: false
        });
      });
    });

    while (cursorIndex < flatWords.length && flatWords[cursorIndex].revealed) {
      cursorIndex += 1;
    }

    // كشف الكلمات الأولى التي تلاها المستخدم للتو لتحديد السورة
    if (initialTokens.length > 0) {
      initialTokens.forEach((tok) => {
        const normTok = normalizeArabic(tok);
        if (cursorIndex < flatWords.length) {
          const exp = flatWords[cursorIndex];
          if (exp.norm === normTok || (exp.norm.length > 2 && normTok.includes(exp.norm))) {
            exp.revealed = true;
            cursorIndex += 1;
          }
        }
      });
    }
  }

  function getHistoricalClass(wordId) {
    const rec = mistakesMap[wordId];
    if (!rec || rec.score <= 0) return '';
    if (rec.score >= 3) return 'hist-level-3';
    if (rec.score === 2) return 'hist-level-2';
    return 'hist-level-1';
  }

  function recordMistake(wordObj) {
    const prev = mistakesMap[wordObj.id] || {
      word: wordObj.raw,
      surahName: wordObj.surahName,
      ayah: wordObj.ayahNum,
      audioUrl: wordObj.audioUrl,
      score: 0
    };
    mistakesMap[wordObj.id] = {
      ...prev,
      score: Math.min(5, (prev.score || 0) + 1)
    };
    saveMistakes();
    renderMistakesHistory();
  }

  function fadeHistoricalMistake(wordObj) {
    const rec = mistakesMap[wordObj.id];
    if (!rec) return;
    rec.score = Math.max(0, rec.score - 1);
    if (rec.score === 0) delete mistakesMap[wordObj.id];
    saveMistakes();
    renderMistakesHistory();
  }

  function renderPageAyahs() {
    ayahsFlowEl.innerHTML = '';
    let lastAyahIndex = -1;
    let lastSurahNum = -1;

    flatWords.forEach((wordObj, idx) => {
      if (wordObj.surahNum !== lastSurahNum) {
        if (lastAyahIndex !== -1) {
          const prevAyahNum = flatWords[idx - 1].ayahNum;
          const endNumSpan = document.createElement('span');
          endNumSpan.className = 't-ayah-num';
          endNumSpan.textContent = String(prevAyahNum);
          ayahsFlowEl.appendChild(endNumSpan);
        }

        const banner = document.createElement('div');
        banner.className = 'mushaf-surah-banner';
        banner.style.marginTop = lastSurahNum === -1 ? '0' : '1.25rem';
        banner.innerHTML = `<h3>${wordObj.surahName}</h3>`;
        ayahsFlowEl.appendChild(banner);

        if (wordObj.ayahNum === 1 && wordObj.surahNum !== 1 && wordObj.surahNum !== 9) {
          const basmalah = document.createElement('p');
          basmalah.className = 'mushaf-basmalah';
          basmalah.textContent = 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ';
          ayahsFlowEl.appendChild(basmalah);
        }

        lastSurahNum = wordObj.surahNum;
        lastAyahIndex = wordObj.ayahIndex;
      } else if (wordObj.ayahIndex !== lastAyahIndex && lastAyahIndex !== -1) {
        const prevAyahNum = flatWords[idx - 1].ayahNum;
        const numSpan = document.createElement('span');
        numSpan.className = 't-ayah-num';
        numSpan.textContent = String(prevAyahNum);
        ayahsFlowEl.appendChild(numSpan);
        lastAyahIndex = wordObj.ayahIndex;
      }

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
      span.title = wordObj.revealed ? 'اضغط لتمييز خطأ' : 'اضغط لكشف الكلمة';

      span.addEventListener('click', () => {
        if (!wordObj.revealed) {
          wordObj.revealed = true;
          fadeHistoricalMistake(wordObj);
          while (cursorIndex < flatWords.length && flatWords[cursorIndex].revealed) {
            cursorIndex += 1;
          }
          renderPageAyahs();
          checkPageCompletion();
        } else {
          // عند الضغط على كلمة ظاهرة يعلّمها كخطأ أحمر مع صوت تنبيه
          wordObj.mistakeNow = true;
          playErrorBeep();
          recordMistake(wordObj);
          renderPageAyahs();
        }
      });

      ayahsFlowEl.appendChild(span);
    });

    if (flatWords.length > 0) {
      const lastNum = flatWords[flatWords.length - 1].ayahNum;
      const numSpan = document.createElement('span');
      numSpan.className = 't-ayah-num';
      numSpan.textContent = String(lastNum);
      ayahsFlowEl.appendChild(numSpan);
    }
  }

  function checkPageCompletion() {
    if (flatWords.length === 0 || cursorIndex < flatWords.length) return;
    if (currentPage < TOTAL_MUSHAF_PAGES) {
      toast(`ما شاء اللَّه! أتممت صفحة ${currentPage} — جارٍ التقليب للصفحة التالية 📖`);
      setTimeout(() => {
        loadPage(currentPage + 1);
      }, 950);
    } else {
      stopListening();
      toast('ما شاء اللَّه! أتممت المصحف كاملاً 🌟');
    }
  }

  function renderMistakesHistory() {
    const entries = Object.values(mistakesMap);
    historyListEl.innerHTML = '';
    if (entries.length === 0) {
      historyListEl.innerHTML = '<p style="font-size:0.88rem;color:var(--text-muted)">لا توجد أخطاء مسجلة حالياً — بارك اللَّه في حفظك 🌿</p>';
      return;
    }

    entries.forEach((item) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'history-chip';
      chip.title = 'اضغط لسماع النطق الصحيح للآية';
      chip.innerHTML = `
        <span class="word-ar">${item.word}</span>
        <span class="mistake-meta">${item.surahName || ''} (آية ${item.ayah})</span>
        <span>🔊</span>
      `;
      chip.addEventListener('click', () => {
        if (previewAudio) previewAudio.pause();
        previewAudio = new Audio(item.audioUrl);
        previewAudio.play().catch(() => toast('تعذّر تشغيل صوت الآية'));
      });
      historyListEl.appendChild(chip);
    });
  }

  // معالجة الصوت: تحديد السورة أولاً، ثم تتبّع الكلمات ورصد الخطأ بالأحمر + صوت تنبيه
  function processSpokenWords(spokenText, isFinal) {
    if (!isDetected) {
      autoDetectSurahAndAyah(spokenText);
      return;
    }

    statusLine.textContent = `سمعتُ: «${spokenText}»`;
    const spokenTokens = spokenText.split(/\s+/).map(normalizeArabic).filter(Boolean);

    spokenTokens.forEach((token) => {
      if (cursorIndex >= flatWords.length) return;
      const expected = flatWords[cursorIndex];

      if (isFuzzyMatch(expected.norm, token)) {
        expected.revealed = true;
        expected.mistakeNow = false;
        fadeHistoricalMistake(expected);
        cursorIndex += 1;
        while (cursorIndex < flatWords.length && flatWords[cursorIndex].revealed) {
          cursorIndex += 1;
        }
        detectedPill.textContent = `📖 ${expected.surahName} • آية ${expected.ayahNum}`;
      } else if (cursorIndex + 1 < flatWords.length && isFuzzyMatch(flatWords[cursorIndex + 1].norm, token)) {
        // تجاوز كلمة -> يظهرها باللون الأحمر ويعمل صوت تنبيه ويكمل
        expected.revealed = true;
        expected.mistakeNow = true;
        playErrorBeep();
        recordMistake(expected);
        cursorIndex += 1;
        flatWords[cursorIndex].revealed = true;
        cursorIndex += 1;
      } else if (cursorIndex + 2 < flatWords.length && isFuzzyMatch(flatWords[cursorIndex + 2].norm, token)) {
        // تسامح لو نطق كلمة بعد كلمتين
        expected.revealed = true;
        expected.mistakeNow = true;
        playErrorBeep();
        recordMistake(expected);
        cursorIndex += 1;
      }
    });

    renderPageAyahs();
    checkPageCompletion();
  }

  function startListening() {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      toast('متصفحك لا يدعم التعرّف الصوتي — استخدم جوجل كروم');
      return;
    }

    isDetected = false;
    detectedPill.hidden = true;

    recognition = new SpeechRec();
    recognition.lang = 'ar-SA';
    recognition.continuous = true;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      const last = event.results[event.results.length - 1];
      const text = last[0].transcript;
      if (text.trim().length > 0) {
        processSpokenWords(text, last.isFinal);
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
    startBtn.classList.add('listening');
    startBtn.textContent = '⏹️ إيقاف التلاوة';
    statusLine.textContent = '🎙️ أستمع إليك الآن... اقرأ أي آية وسأحدد السورة وأفتح المصحف فوراً';
  }

  function stopListening() {
    isListening = false;
    if (recognition) {
      try { recognition.stop(); } catch {}
      recognition = null;
    }
    startBtn.classList.remove('listening');
    startBtn.textContent = '🎙️ ابدأ التلاوة';
  }

  startBtn.addEventListener('click', () => {
    if (isListening) stopListening();
    else startListening();
  });

  // تقليب الصفحات
  prevPageBtn.addEventListener('click', () => { if (currentPage > 1) loadPage(currentPage - 1); });
  prevPageBottomBtn.addEventListener('click', () => { if (currentPage > 1) loadPage(currentPage - 1); });
  nextPageBtn.addEventListener('click', () => { if (currentPage < TOTAL_MUSHAF_PAGES) loadPage(currentPage + 1); });
  nextPageBottomBtn.addEventListener('click', () => { if (currentPage < TOTAL_MUSHAF_PAGES) loadPage(currentPage + 1); });

  hintWordBtn.addEventListener('click', () => {
    if (cursorIndex >= flatWords.length) return;
    flatWords[cursorIndex].revealed = true;
    cursorIndex += 1;
    while (cursorIndex < flatWords.length && flatWords[cursorIndex].revealed) {
      cursorIndex += 1;
    }
    renderPageAyahs();
    checkPageCompletion();
  });

  clearHistoryBtn.addEventListener('click', () => {
    mistakesMap = {};
    saveMistakes();
    renderPageAyahs();
    renderMistakesHistory();
    toast('تم مسح سجل الأخطاء');
  });

  // عرض سجل الأخطاء عند الفتح
  renderMistakesHistory();

  window.KonTarteelModule = {
    onHide: () => stopListening()
  };
})();
