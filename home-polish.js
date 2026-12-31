// ==================== تطوير وتنظيف الصفحة الرئيسية ====================
(function () {
  'use strict';

  let navGuardUntil = 0;

  function ensureAudioPlayer() {
    let audio = document.getElementById('konHomeAyahAudio');
    if (!audio) {
      audio = document.createElement('audio');
      audio.id = 'konHomeAyahAudio';
      audio.preload = 'none';
      document.body.appendChild(audio);
    }
    return audio;
  }

  function showMiniToast(msg) {
    const existing = document.getElementById('konHomeToast');
    if (existing) existing.remove();
    const toast = document.createElement('div');
    toast.id = 'konHomeToast';
    toast.textContent = msg;
    toast.style.cssText = [
      'position:fixed',
      'bottom:18px',
      'left:50%',
      'transform:translateX(-50%)',
      'z-index:9999',
      'padding:0.55rem 1rem',
      'border-radius:999px',
      'background:#0d172a',
      'color:#f8fafc',
      'border:1px solid rgba(234,179,8,0.45)',
      'font-size:0.88rem',
      'box-shadow:0 8px 24px rgba(0,0,0,0.35)'
    ].join(';');
    document.body.appendChild(toast);
    window.setTimeout(() => { if (toast && toast.parentNode) toast.remove(); }, 2400);
  }

  function bindHomeActions() {
    // Prevent accidental page switch on Ayah of the Day "استماع"
    document.addEventListener('click', (e) => {
      const btn = e.target.closest('button, a');
      if (!btn) return;
      const text = (btn.textContent || '').trim();
      const ayahCard = btn.closest('[class*="ayah"], [id*="ayah"], .verse-card, .daily-ayah, .hero-ayah');
      const isListen = btn.dataset.action === 'listen-ayah' || btn.id === 'listenAyahBtn' || (ayahCard && /استماع/.test(text));
      if (!isListen) return;

      if (btn.tagName === 'A' || btn.hasAttribute('href')) e.preventDefault();
      e.stopImmediatePropagation();
      navGuardUntil = Date.now() + 2000;

      const audio = ensureAudioPlayer();
      const surah = Number(btn.dataset.surah || (ayahCard && ayahCard.dataset.surah) || 114);
      const ayah = Number(btn.dataset.ayah || (ayahCard && ayahCard.dataset.ayah) || 3);
      const key = `${String(surah).padStart(3, '0')}${String(ayah).padStart(3, '0')}`;
      const url = btn.dataset.audioUrl || `https://everyayah.com/data/Alafasy_128kbps/${key}.mp3`;

      if (!audio.paused && audio.dataset.key === key) {
        audio.pause();
        btn.classList.remove('is-playing');
        showMiniToast('تم إيقاف تلاوة الآية');
        return;
      }

      document.querySelectorAll('.is-playing').forEach((el) => el.classList.remove('is-playing'));
      audio.dataset.key = key;
      audio.src = url;
      btn.classList.add('is-playing');
      showMiniToast('جارٍ تشغيل تلاوة آية اليوم...');
      audio.play().catch(() => {
        btn.classList.remove('is-playing');
        showMiniToast('تعذّر تشغيل الصوت الآن');
      });
      audio.onended = () => {
        btn.classList.remove('is-playing');
      };
    }, true);

    // Block stray view/hash switches right after clicking listen
    const origPush = history.pushState;
    history.pushState = function (...args) {
      if (Date.now() < navGuardUntil) return;
      return origPush.apply(this, args);
    };
    window.addEventListener('hashchange', (e) => {
      if (Date.now() < navGuardUntil) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    }, true);
  }

  function sanitizeHomeDom() {
    // Remove any stray recitation/tarteel/fajr widgets accidentally injected on home view
    const home = document.getElementById('view-home') || document.querySelector('[data-view="home"]');
    if (home) {
      home.querySelectorAll('#konRecPanel, #konRecitationControls, #konRecitationContainer, #konFajrCompanionRoot').forEach((el) => el.remove());
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      sanitizeHomeDom();
      bindHomeActions();
    });
  } else {
    sanitizeHomeDom();
    bindHomeActions();
  }
})();
