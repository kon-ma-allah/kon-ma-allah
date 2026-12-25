// ==================== Kon Ma Allah: Zero-Download Voice Recitation & Hifz ====================
(function () {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  function normalizeArabic(text) {
    return (text || '')
      .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/[إأآا]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[^\u0621-\u064A\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function tokenMatches(spokenNorm, expectedNorm) {
    if (!spokenNorm || !expectedNorm) return false;
    if (spokenNorm === expectedNorm) return true;
    if (expectedNorm.length >= 3 && spokenNorm.includes(expectedNorm)) return true;
    if (spokenNorm.length >= 3 && expectedNorm.includes(spokenNorm)) return true;
    return false;
  }

  const state = {
    recognition: null,
    isListening: false,
    hideWords: false,
    currentIndex: 0,
    ayahs: [],
    ayahIndex: 0,
    onAyahComplete: null,
  };

  function getContainer() {
    return document.getElementById('konRecitationContainer') || document.querySelector('[data-recitation-container]');
  }

  function renderCurrentAyahWords() {
    const container = getContainer();
    if (!container) return;
    const ayahText = state.ayahs[state.ayahIndex] || container.dataset.ayahText || '';
    const words = ayahText.trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;

    const wordSpans = words.map((w, idx) => {
      const norm = normalizeArabic(w);
      const cls = ['kon-rec-word'];
      if (state.hideWords && idx >= state.currentIndex) cls.push('is-hidden');
      if (idx < state.currentIndex) cls.push('is-correct');
      return `<span class="${cls.join(' ')}" data-word-idx="${idx}" data-norm="${norm}">${w}</span>`;
    });

    container.innerHTML = `<div class="kon-rec-ayah-words" dir="rtl">${wordSpans.join(' ')}</div>`;
    container.classList.toggle('is-hifz-hidden', !!state.hideWords);
  }

  function advanceAyahIfDone() {
    const container = getContainer();
    if (!container) return;
    const words = container.querySelectorAll('.kon-rec-word');
    if (words.length && state.currentIndex >= words.length) {
      if (typeof state.onAyahComplete === 'function') {
        state.onAyahComplete(state.ayahIndex);
      }
      if (state.ayahIndex + 1 < state.ayahs.length) {
        state.ayahIndex += 1;
        state.currentIndex = 0;
        renderCurrentAyahWords();
      }
      const nextBtn = document.querySelector('[data-next-ayah], #nextAyahBtn, .next-ayah-btn');
      if (nextBtn) nextBtn.click();
    }
  }

  function handleTranscript(transcript, isFinal) {
    const container = getContainer();
    if (!container) return;
    const wordEls = Array.from(container.querySelectorAll('.kon-rec-word'));
    if (!wordEls.length) return;

    const spokenTokens = normalizeArabic(transcript).split(' ').filter(Boolean);
    if (!spokenTokens.length) return;

    let matchedAny = false;
    for (const tok of spokenTokens) {
      if (state.currentIndex >= wordEls.length) break;
      const target = wordEls[state.currentIndex];
      const targetNorm = target.dataset.norm || normalizeArabic(target.textContent);
      if (tokenMatches(tok, targetNorm)) {
        target.classList.remove('is-hidden', 'is-wrong', 'is-alert');
        target.classList.add('is-correct');
        state.currentIndex += 1;
        matchedAny = true;
      } else if (isFinal) {
        target.classList.remove('is-hidden');
        target.classList.add('is-wrong', 'is-alert');
        setTimeout(() => target.classList.remove('is-alert'), 900);
      }
    }

    if (matchedAny) {
      advanceAyahIfDone();
    }
  }

  function startRecitation() {
    if (!SR) {
      alert('متصفحك لا يدعم التعرف الصوتي المباشر (Web Speech API). جرّب Chrome أو Edge.');
      return;
    }
    if (state.isListening) return;

    renderCurrentAyahWords();
    const rec = new SR();
    rec.lang = 'ar-SA';
    rec.continuous = true;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      let combined = '';
      let finalFlag = false;
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        combined += ' ' + (res[0] ? res[0].transcript : '');
        if (res.isFinal) finalFlag = true;
      }
      handleTranscript(combined.trim(), finalFlag);
    };

    rec.onerror = () => {};
    rec.onend = () => {
      if (state.isListening) {
        try { rec.start(); } catch (_) {}
      }
    };

    state.recognition = rec;
    state.isListening = true;
    try { rec.start(); } catch (_) {}
    syncButtons();
  }

  function stopRecitation() {
    state.isListening = false;
    if (state.recognition) {
      try { state.recognition.stop(); } catch (_) {}
      state.recognition = null;
    }
    syncButtons();
  }

  function toggleHideWords() {
    state.hideWords = !state.hideWords;
    renderCurrentAyahWords();
    syncButtons();
  }

  function syncButtons() {
    const startBtn = document.getElementById('konStartRecitationBtn');
    const hideBtn = document.getElementById('konToggleHideWordsBtn');
    if (startBtn) {
      startBtn.textContent = state.isListening ? 'إيقاف التسميع بالصوت' : 'بدء التسميع بالصوت';
      startBtn.classList.toggle('is-listening', state.isListening);
    }
    if (hideBtn) {
      hideBtn.textContent = state.hideWords ? 'إظهار النص' : 'إخفاء/إظهار النص لاختبار الحفظ';
      hideBtn.setAttribute('aria-pressed', String(state.hideWords));
    }
  }

  function setAyahs(ayahList, startIdx) {
    state.ayahs = Array.isArray(ayahList) ? ayahList : [];
    state.ayahIndex = Math.max(0, startIdx || 0);
    state.currentIndex = 0;
    renderCurrentAyahWords();
  }

  function bindUi() {
    const startBtn = document.getElementById('konStartRecitationBtn');
    const hideBtn = document.getElementById('konToggleHideWordsBtn');
    if (startBtn && !startBtn.dataset.konBound) {
      startBtn.dataset.konBound = '1';
      startBtn.addEventListener('click', () => {
        if (state.isListening) stopRecitation();
        else startRecitation();
      });
    }
    if (hideBtn && !hideBtn.dataset.konBound) {
      hideBtn.dataset.konBound = '1';
      hideBtn.addEventListener('click', toggleHideWords);
    }
    renderCurrentAyahWords();
    syncButtons();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bindUi);
  } else {
    bindUi();
  }

  window.KonRecitation = {
    normalizeArabic,
    start: startRecitation,
    stop: stopRecitation,
    toggleHide: toggleHideWords,
    setAyahs,
    renderWords: renderCurrentAyahWords,
  };
})();