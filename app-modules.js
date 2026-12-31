/* ================================================================
   كن مع اللَّه — وحدة التسميع الذكي واختبار الحفظ (Pure JS / Web Speech API)
   ================================================================ */
(function () {
  'use strict';

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function normalizeQuranText(text) {
    if (!text) return '';
    let s = String(text)
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/[إأآٱا]/g, 'ا')
      .replace(/[ىي]/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/\u0640/g, '');

    const specialMap = [
      [/\bالصلوه\b/g, 'الصلاه'],
      [/\bالزكوه\b/g, 'الزكاه'],
      [/\bالحيوه\b/g, 'الحياه'],
      [/\bالرحمن\b/g, 'الرحمان'],
      [/\bملك\b/g, 'مالك'],
    ];
    for (const [rx, rep] of specialMap) {
      s = s.replace(rx, rep);
    }

    return s
      .replace(/[^\u0621-\u064A\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function levenshteinDistance(a, b) {
    const m = a.length;
    const n = b.length;
    if (m === 0) return n;
    if (n === 0) return m;
    const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
    for (let i = 0; i <= m; i++) dp[i][0] = i;
    for (let j = 0; j <= n; j++) dp[0][j] = j;
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(
          dp[i - 1][j] + 1,
          dp[i][j - 1] + 1,
          dp[i - 1][j - 1] + cost
        );
      }
    }
    return dp[m][n];
  }

  function similarityRatio(a, b) {
    if (!a || !b) return 0;
    if (a === b) return 1;
    const maxLen = Math.max(a.length, b.length);
    if (maxLen === 0) return 1;
    return 1 - levenshteinDistance(a, b) / maxLen;
  }

  function isWordMatch(spokenNorm, expectedNorm) {
    if (!spokenNorm || !expectedNorm) return false;
    if (spokenNorm === expectedNorm) return true;
    const minLen = Math.min(spokenNorm.length, expectedNorm.length);
    if (minLen >= 4) {
      return similarityRatio(spokenNorm, expectedNorm) >= 0.8;
    }
    return spokenNorm.includes(expectedNorm) || expectedNorm.includes(spokenNorm);
  }

  const state = {
    recognition: null,
    isListening: false,
    hideWords: false,
    ayahs: [],
    ayahIndex: 0,
    wordIndex: 0,
    processedResultIndex: 0,
    lastStatus: '',
  };

  function el(id) {
    return document.getElementById(id) || null;
  }

  function setStatus(msg) {
    state.lastStatus = msg;
    const statusEl = el('konRecStatus');
    if (statusEl) statusEl.textContent = msg;
  }

  function getAyahContainer() {
    return el('konRecitationContainer') || document.querySelector('[data-recitation-container]');
  }

  function getSourceAyahs() {
    if (Array.isArray(state.ayahs) && state.ayahs.length) return state.ayahs;
    if (window.KON_CURRENT_AYAHS && Array.isArray(window.KON_CURRENT_AYAHS) && window.KON_CURRENT_AYAHS.length) {
      state.ayahs = window.KON_CURRENT_AYAHS.slice();
      return state.ayahs;
    }
    const domAyahs = Array.from(document.querySelectorAll('[data-ayah-text], .ayah-text, .quran-ayah'));
    if (domAyahs.length) {
      state.ayahs = domAyahs.map((node) => (node.dataset.ayahText || node.textContent || '').trim()).filter(Boolean);
      if (state.ayahs.length) return state.ayahs;
    }
    const container = getAyahContainer();
    const fallbackText = container && container.dataset ? (container.dataset.ayahText || '').trim() : '';
    if (fallbackText) {
      state.ayahs = [fallbackText];
      return state.ayahs;
    }
    return [];
  }

  function renderAyah() {
    const container = getAyahContainer();
    if (!container) return;

    const ayahs = getSourceAyahs();
    const currentText = ayahs[state.ayahIndex] || '';
    const words = currentText.split(/\s+/).filter(Boolean);

    if (!words.length) {
      container.innerHTML = '<p class="kon-rec-empty">اختر سورة أو آية للبدء بالتسميع.</p>';
      return;
    }

    const spans = words.map((word, idx) => {
      const norm = normalizeQuranText(word);
      const classes = ['kon-rec-word'];
      if (idx < state.wordIndex) classes.push('is-correct');
      else if (state.hideWords) classes.push('is-hidden');
      if (idx === state.wordIndex) classes.push('is-current');
      return `<span class="${classes.join(' ')}" data-idx="${idx}" data-norm="${norm}" title="انقر لتخطي هذه الكلمة">${word}</span>`;
    });

    container.innerHTML = `<div class="kon-rec-words" dir="rtl">${spans.join(' ')}</div>`;
    container.classList.toggle('is-hidden-mode', state.hideWords);

    container.querySelectorAll('.kon-rec-word').forEach((span) => {
      span.addEventListener('click', () => {
        const idx = Number(span.dataset.idx);
        if (!Number.isNaN(idx) && idx >= state.wordIndex) {
          skipWord(idx);
        }
      });
    });

    if (typeof container.scrollIntoView === 'function') {
      container.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function skipWord(targetIdx) {
    const container = getAyahContainer();
    if (!container) return;
    const words = container.querySelectorAll('.kon-rec-word');
    if (!words.length) return;
    const idx = typeof targetIdx === 'number' ? targetIdx : state.wordIndex;
    if (idx < words.length) {
      const node = words[idx];
      node.classList.remove('is-hidden', 'is-wrong', 'is-current');
      node.classList.add('is-skipped');
      state.wordIndex = Math.max(state.wordIndex, idx + 1);
      checkAyahCompletion(words.length);
      renderAyah();
    }
  }

  function checkAyahCompletion(totalWords) {
    if (state.wordIndex < totalWords) return;
    const ayahs = getSourceAyahs();
    if (state.ayahIndex + 1 < ayahs.length) {
      state.ayahIndex += 1;
      state.wordIndex = 0;
      state.processedResultIndex = 0;
      setStatus(`أحسنت! الانتقال إلى الآية ${state.ayahIndex + 1}`);
      renderAyah();
    } else {
      setStatus('تم إتمام الآيات المتاحة بنجاح.');
    }
  }

  function flashWrongWord(node) {
    if (!node) return;
    node.classList.remove('is-hidden');
    node.classList.add('is-wrong', 'is-flash');
    setStatus('تنبيه: الكلمة غير مطابقة، أعد نطقها وسيتم تصحيحها تلقائياً.');
    window.setTimeout(() => {
      if (node) node.classList.remove('is-flash');
    }, 850);
  }

  function handleSpeechTokens(transcript, isFinal) {
    const container = getAyahContainer();
    if (!container) return;
    const wordNodes = Array.from(container.querySelectorAll('.kon-rec-word'));
    if (!wordNodes.length) return;

    const normTranscript = normalizeQuranText(transcript);
    if (!normTranscript) return;
    const tokens = normTranscript.split(' ').filter(Boolean);

    let progressed = false;
    for (const tok of tokens) {
      if (state.wordIndex >= wordNodes.length) break;
      const currentNode = wordNodes[state.wordIndex];
      const expectedNorm = currentNode.dataset.norm || normalizeQuranText(currentNode.textContent);

      if (isWordMatch(tok, expectedNorm)) {
        currentNode.classList.remove('is-hidden', 'is-wrong', 'is-flash', 'is-current');
        currentNode.classList.add('is-correct');
        state.wordIndex += 1;
        progressed = true;
      } else if (isFinal) {
        flashWrongWord(currentNode);
      }
    }

    if (progressed) {
      checkAyahCompletion(wordNodes.length);
      renderAyah();
    }
  }

  function updateControlsUi() {
    const toggleBtn = el('konRecToggleBtn');
    const hideBtn = el('konRecHideBtn');
    if (toggleBtn) {
      toggleBtn.textContent = state.isListening ? 'إيقاف التسميع' : 'بدء التسميع بالصوت';
      toggleBtn.setAttribute('aria-pressed', String(state.isListening));
      toggleBtn.classList.toggle('is-active', state.isListening);
    }
    if (hideBtn) {
      hideBtn.textContent = state.hideWords ? 'إظهار الكلمات' : 'إخفاء/إظهار الكلمات';
      hideBtn.setAttribute('aria-pressed', String(state.hideWords));
    }
  }

  function startListening() {
    if (!SR) {
      setStatus('متصفحك الحالي (مثل Firefox) لا يدعم Web Speech API للتعرف الصوتي المباشر.');
      updateControlsUi();
      return;
    }
    if (state.isListening) return;

    renderAyah();
    state.isListening = true;
    state.processedResultIndex = 0;
    updateControlsUi();
    setStatus('جارٍ الاستماع... اقرأ بوضوح.');

    const rec = new SR();
    rec.lang = 'ar-SA';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      for (let i = state.processedResultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = res && res[0] ? res[0].transcript : '';
        if (txt) {
          handleSpeechTokens(txt, Boolean(res.isFinal));
        }
        if (res && res.isFinal) {
          state.processedResultIndex = i + 1;
        }
      }
    };

    rec.onerror = (event) => {
      const err = event && event.error ? event.error : '';
      if (err === 'not-allowed' || err === 'service-not-allowed') {
        state.isListening = false;
        setStatus('تم رفض إذن الميكروفون. يرجى السماح بالوصول للميكروفون من إعدادات المتصفح.');
        updateControlsUi();
      } else if (err === 'no-speech') {
        setStatus('لم يُلتقط صوت بعد؛ واصل القراءة.');
      } else {
        setStatus('حدث خطأ مؤقت في التعرف الصوتي؛ جارٍ المحاولة.');
      }
    };

    rec.onend = () => {
      state.processedResultIndex = 0;
      if (state.isListening) {
        window.setTimeout(() => {
          if (!state.isListening) return;
          try {
            rec.start();
          } catch (_) {}
        }, 120);
      } else {
        updateControlsUi();
      }
    };

    state.recognition = rec;
    try {
      rec.start();
    } catch (_) {
      setStatus('تعذّر بدء جلسة الميكروفون.');
      state.isListening = false;
      updateControlsUi();
    }
  }

  function stopListening() {
    state.isListening = false;
    state.processedResultIndex = 0;
    if (state.recognition) {
      const rec = state.recognition;
      state.recognition = null;
      try { rec.stop(); } catch (_) {}
    }
    updateControlsUi();
    setStatus('تم إيقاف التسميع.');
  }

  function toggleHideWords() {
    state.hideWords = !state.hideWords;
    renderAyah();
    updateControlsUi();
  }

  function setAyahs(list, startIndex) {
    state.ayahs = Array.isArray(list) ? list.slice() : [];
    state.ayahIndex = Math.max(0, Number(startIndex) || 0);
    state.wordIndex = 0;
    state.processedResultIndex = 0;
    renderAyah();
  }

  function init() {
    const toggleBtn = el('konRecToggleBtn');
    const hideBtn = el('konRecHideBtn');
    if (toggleBtn && !toggleBtn.dataset.bound) {
      toggleBtn.dataset.bound = '1';
      toggleBtn.addEventListener('click', () => {
        if (state.isListening) stopListening();
        else startListening();
      });
    }
    if (hideBtn && !hideBtn.dataset.bound) {
      hideBtn.dataset.bound = '1';
      hideBtn.addEventListener('click', toggleHideWords);
    }
    renderAyah();
    updateControlsUi();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.KonQuranRecitation = {
    normalizeQuranText,
    startListening,
    stopListening,
    toggleHideWords,
    skipWord,
    setAyahs,
    renderAyah,
  };
})();
