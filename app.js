(function () {
  const DEFAULT_ACCENT = '#e0b04b';

  // إشعار خفيف
  const toastEl = document.getElementById('toast');
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2400);
  }

  // 1. طي وفتح القائمة الجانبية
  const sidebar = document.getElementById('sidebar');
  const sidebarToggleBtn = document.getElementById('sidebarToggleBtn');
  function applySidebarState(collapsed) {
    if (!sidebar) return;
    sidebar.classList.toggle('collapsed', collapsed);
    sidebarToggleBtn.setAttribute('aria-expanded', String(!collapsed));
    localStorage.setItem('kon_sidebar_collapsed', collapsed ? '1' : '0');
  }
  applySidebarState(localStorage.getItem('kon_sidebar_collapsed') === '1');
  if (sidebarToggleBtn) {
    sidebarToggleBtn.addEventListener('click', () => {
      applySidebarState(!sidebar.classList.contains('collapsed'));
    });
  }

  const allNavLinks = document.querySelectorAll('[data-nav]');
  allNavLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const target = link.dataset.nav;
      allNavLinks.forEach((el) => {
        el.classList.toggle('active', el.dataset.nav === target);
      });
    });
  });

  // 2. الساعة والتاريخ الهجري
  const liveClockEl = document.getElementById('liveClock');
  const hijriDateEl = document.getElementById('hijriDate');
  function updateDateTime() {
    const now = new Date();
    if (liveClockEl) {
      liveClockEl.textContent = now.toLocaleTimeString('ar-EG', {
        hour: '2-digit',
        minute: '2-digit'
      });
    }
    if (hijriDateEl) {
      try {
        hijriDateEl.textContent = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
          weekday: 'long',
          day: 'numeric',
          month: 'long'
        }).format(now);
      } catch {
        hijriDateEl.textContent = '';
      }
    }
  }
  updateDateTime();
  setInterval(updateDateTime, 30000);

  // 3. لوحة آية اليوم البصرية المتغيرة عند كل فتح
  const ayahSlides = [
    {
      id: 'tur-48',
      text: '﴿ وَاصْبِرْ لِحُكْمِ رَبِّكَ فَإِنَّكَ بِأَعْيُنِنَا ﴾',
      ref: '(سورة الطور : 48)',
      theme: 'theme-mountains',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/052048.mp3'
    },
    {
      id: 'sharh-6',
      text: '﴿ إِنَّ مَعَ الْعُسْرِ يُسْرًا ﴾',
      ref: '(سورة الشرح : 6)',
      theme: 'theme-night',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/094006.mp3'
    },
    {
      id: 'talaq-2',
      text: '﴿ وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا ﴾',
      ref: '(سورة الطلاق : 2)',
      theme: 'theme-lightbeam',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/065002.mp3'
    },
    {
      id: 'shuara-83',
      text: '﴿ رَبِّ هَبْ لِي حُكْمًا وَأَلْحِقْنِي بِالصَّالِحِينَ ﴾',
      ref: '(سورة الشعراء : 83)',
      theme: 'theme-sea',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/026083.mp3'
    },
    {
      id: 'rad-28',
      text: '﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾',
      ref: '(سورة الرعد : 28)',
      theme: 'theme-dawn',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/013028.mp3'
    }
  ];

  // اختيار آية مختلفة في كل مرة يفتح فيها المستخدم التطبيق
  const lastIndex = parseInt(localStorage.getItem('kon_last_ayah_idx') || '-1', 10);
  let currentSlideIdx = (lastIndex + 1) % ayahSlides.length;
  localStorage.setItem('kon_last_ayah_idx', String(currentSlideIdx));

  const ayahBanner = document.getElementById('ayahBanner');
  const bannerAyahText = document.getElementById('bannerAyahText');
  const bannerAyahRef = document.getElementById('bannerAyahRef');
  const bannerDots = document.getElementById('bannerDots');
  const saveAyahBtn = document.getElementById('saveAyahBtn');
  const saveAyahLabel = document.getElementById('saveAyahLabel');
  const shareAyahBtn = document.getElementById('shareAyahBtn');
  const listenAyahBtn = document.getElementById('listenAyahBtn');
  const listenAyahLabel = document.getElementById('listenAyahLabel');
  const nextBannerBtn = document.getElementById('nextBannerBtn');

  let currentAudio = null;

  function stopAudio() {
    if (currentAudio) {
      currentAudio.pause();
      currentAudio = null;
    }
    if (listenAyahLabel) listenAyahLabel.textContent = 'استماع';
  }

  function getSavedAyahs() {
    try {
      return JSON.parse(localStorage.getItem('kon_saved_ayahs') || '[]');
    } catch {
      return [];
    }
  }

  function renderSlide(idx) {
    stopAudio();
    currentSlideIdx = idx;
    const slide = ayahSlides[idx];
    ayahBanner.className = 'ayah-banner ' + slide.theme;
    bannerAyahText.textContent = slide.text;
    bannerAyahRef.textContent = slide.ref;

    const saved = getSavedAyahs().includes(slide.id);
    saveAyahBtn.classList.toggle('saved', saved);
    saveAyahLabel.textContent = saved ? 'محفوظة ✓' : 'حفظ';

    const dots = bannerDots.querySelectorAll('.dot-btn');
    dots.forEach((d, i) => d.classList.toggle('active', i === idx));
  }

  ayahSlides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'dot-btn';
    dot.setAttribute('aria-label', 'آية ' + (i + 1));
    dot.addEventListener('click', () => renderSlide(i));
    bannerDots.appendChild(dot);
  });

  renderSlide(currentSlideIdx);

  nextBannerBtn.addEventListener('click', () => {
    renderSlide((currentSlideIdx + 1) % ayahSlides.length);
  });

  saveAyahBtn.addEventListener('click', () => {
    const slide = ayahSlides[currentSlideIdx];
    const list = getSavedAyahs();
    const exists = list.includes(slide.id);
    const updated = exists ? list.filter((id) => id !== slide.id) : [...list, slide.id];
    localStorage.setItem('kon_saved_ayahs', JSON.stringify(updated));
    renderSlide(currentSlideIdx);
    showToast(exists ? 'تمت إزالة الآية من المحفوظات' : 'تم حفظ الآية في المفضلة ⭐');
  });

  shareAyahBtn.addEventListener('click', async () => {
    const slide = ayahSlides[currentSlideIdx];
    const shareText = `${slide.text}\n${slide.ref}\n— تطبيق كن مع اللَّه`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'كن مع اللَّه', text: shareText });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(shareText);
      showToast('تم نسخ الآية للمشاركة 🔗');
    } catch {
      showToast('انسخ الآية وشاركها مع من تحب');
    }
  });

  listenAyahBtn.addEventListener('click', () => {
    const slide = ayahSlides[currentSlideIdx];
    if (currentAudio && !currentAudio.paused) {
      stopAudio();
      return;
    }
    stopAudio();
    currentAudio = new Audio(slide.audioUrl);
    listenAyahLabel.textContent = 'إيقاف ⏸';
    currentAudio.play().catch(() => {
      listenAyahLabel.textContent = 'استماع';
      showToast('تعذّر تشغيل الصوت — تأكد من الاتصال بالإنترنت');
    });
    currentAudio.onended = () => {
      listenAyahLabel.textContent = 'استماع';
    };
  });

  // 4. بطاقة رحلتك اليوم مع الله (المحاسبة التفاعلية)
  const todayKey = 'kon_habits_' + new Date().toISOString().slice(0, 10);
  const habitButtons = document.querySelectorAll('.habit-chip');
  const habitsCountBadge = document.getElementById('habitsCountBadge');
  const journeyBarFill = document.getElementById('journeyBarFill');
  const journeyMotivation = document.getElementById('journeyMotivation');
  const ringProgress = document.getElementById('ringProgress');
  const ringPercent = document.getElementById('ringPercent');
  const RING_CIRCUMFERENCE = 314.16;

  function getTodayHabits() {
    try {
      return JSON.parse(localStorage.getItem(todayKey) || '[]');
    } catch {
      return [];
    }
  }

  function renderHabits() {
    const doneList = getTodayHabits();
    const total = habitButtons.length;
    const count = doneList.length;
    const pct = Math.round((count / total) * 100);

    habitButtons.forEach((btn) => {
      btn.classList.toggle('done', doneList.includes(btn.dataset.habit));
    });

    habitsCountBadge.textContent = `${count} / ${total}`;
    journeyBarFill.style.width = `${pct}%`;
    ringPercent.textContent = `${pct}%`;
    ringProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - pct / 100));

    if (count === 0) {
      journeyMotivation.textContent = 'ابدأ يومك بأول خطوة في وردك اليومي';
    } else if (count < total) {
      journeyMotivation.textContent = 'أحسنت! استمر، خطواتك اليوم في ميزان حسناتك 🌿';
    } else {
      journeyMotivation.textContent = 'ما شاء اللَّه! أكملت وردك اليومي كاملاً 🌷';
    }
  }

  habitButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.habit;
      const doneList = getTodayHabits();
      const updated = doneList.includes(id)
        ? doneList.filter((item) => item !== id)
        : [...doneList, id];
      localStorage.setItem(todayKey, JSON.stringify(updated));
      renderHabits();
    });
  });

  renderHabits();

  // 5. وضع كبار السن
  const seniorModeBtn = document.getElementById('seniorModeBtn');
  function applySeniorMode(enabled) {
    document.documentElement.classList.toggle('senior-mode', enabled);
    seniorModeBtn.setAttribute('aria-pressed', String(enabled));
    localStorage.setItem('kon_senior_mode', enabled ? '1' : '0');
  }
  applySeniorMode(localStorage.getItem('kon_senior_mode') === '1');
  seniorModeBtn.addEventListener('click', () => {
    applySeniorMode(!document.documentElement.classList.contains('senior-mode'));
  });

  // 6. مغيّر الألوان والمظهر
  const themeModal = document.getElementById('themeModal');
  const themeBtn = document.getElementById('themeBtn');
  const closeModalBtn = document.getElementById('closeModalBtn');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modeButtons = document.querySelectorAll('.mode-btn');
  const swatches = document.querySelectorAll('.swatch');
  const colorPicker = document.getElementById('customColorPicker');
  const colorHexLabel = document.getElementById('colorHexLabel');
  const resetThemeBtn = document.getElementById('resetThemeBtn');

  function getContrastText(hex) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.substring(0, 2), 16);
    const g = parseInt(clean.substring(2, 4), 16);
    const b = parseInt(clean.substring(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.6 ? '#0f192d' : '#ffffff';
  }

  function applyTheme(mode, accent) {
    document.body.classList.toggle('light-mode', mode === 'light');
    document.documentElement.style.setProperty('--accent', accent);
    document.documentElement.style.setProperty('--accent-contrast', getContrastText(accent));
    colorPicker.value = accent;
    colorHexLabel.textContent = accent;

    modeButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === mode);
    });

    localStorage.setItem('kon_theme_mode', mode);
    localStorage.setItem('kon_theme_accent', accent);
  }

  const savedMode = localStorage.getItem('kon_theme_mode') || 'dark';
  const savedAccent = localStorage.getItem('kon_theme_accent') || DEFAULT_ACCENT;
  applyTheme(savedMode, savedAccent);

  function openModal() {
    themeModal.hidden = false;
    themeModal.setAttribute('aria-hidden', 'false');
    closeModalBtn.focus();
  }
  function closeModal() {
    themeBtn.focus();
    themeModal.hidden = true;
    themeModal.setAttribute('aria-hidden', 'true');
  }

  themeBtn.addEventListener('click', openModal);
  closeModalBtn.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', closeModal);

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const currentAccent = localStorage.getItem('kon_theme_accent') || DEFAULT_ACCENT;
      applyTheme(btn.dataset.mode, currentAccent);
    });
  });

  swatches.forEach((swatch) => {
    swatch.addEventListener('click', () => {
      const currentMode = localStorage.getItem('kon_theme_mode') || 'dark';
      applyTheme(currentMode, swatch.dataset.accent);
    });
  });

  colorPicker.addEventListener('input', (e) => {
    const currentMode = localStorage.getItem('kon_theme_mode') || 'dark';
    applyTheme(currentMode, e.target.value);
  });

  resetThemeBtn.addEventListener('click', () => {
    applyTheme('dark', DEFAULT_ACCENT);
  });
})();