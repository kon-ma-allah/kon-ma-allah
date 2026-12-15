(function () {
  const DEFAULT_ACCENT = '#e0b04b';
  const TOTAL_QURAN_AYAHS = 6236;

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
    }, 2600);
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

  // 3. خلفيات طبيعية ومقدسة متنوعة + سحب آية عشوائية من كامل المصحف (6236 آية)
  const scenicBackgrounds = [
    'https://commons.wikimedia.org/wiki/Special:FilePath/Masjid_al-Haram.JPG?width=1200',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Al-Masjid_an_Nabawi.jpg?width=1200',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Al-Masjid_an-Nabawi2021_31.jpg?width=1200',
    'https://picsum.photos/seed/mountains-dawn/1200/520',
    'https://picsum.photos/seed/calm-ocean-sunset/1200/520',
    'https://picsum.photos/seed/starry-night-sky/1200/520',
    'https://picsum.photos/seed/desert-dunes-gold/1200/520',
    'https://picsum.photos/seed/misty-green-valley/1200/520',
    'https://picsum.photos/seed/peaceful-lake-clouds/1200/520',
    'https://picsum.photos/seed/forest-sunbeams/1200/520',
    'https://picsum.photos/seed/alpine-snow-peaks/1200/520',
    'https://picsum.photos/seed/sea-waves-blue/1200/520',
    'https://picsum.photos/seed/sunrise-horizon/1200/520'
  ];

  const fallbackAyahs = [
    {
      id: 'tur-48',
      text: '﴿ وَاصْبِرْ لِحُكْمِ رَبِّكَ فَإِنَّكَ بِأَعْيُنِنَا ﴾',
      ref: '(سورة الطور : 48)',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/052048.mp3'
    },
    {
      id: 'sharh-6',
      text: '﴿ إِنَّ مَعَ الْعُسْرِ يُسْرًا ﴾',
      ref: '(سورة الشرح : 6)',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/094006.mp3'
    },
    {
      id: 'talaq-2',
      text: '﴿ وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا ﴾',
      ref: '(سورة الطلاق : 2)',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/065002.mp3'
    },
    {
      id: 'rad-28',
      text: '﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾',
      ref: '(سورة الرعد : 28)',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/013028.mp3'
    }
  ];

  let currentAyah = { ...fallbackAyahs[0] };
  let currentAudio = null;

  const bannerBgImg = document.getElementById('bannerBgImg');
  const bannerAyahText = document.getElementById('bannerAyahText');
  const bannerAyahRef = document.getElementById('bannerAyahRef');
  const saveAyahBtn = document.getElementById('saveAyahBtn');
  const saveAyahLabel = document.getElementById('saveAyahLabel');
  const shareAyahBtn = document.getElementById('shareAyahBtn');
  const listenAyahBtn = document.getElementById('listenAyahBtn');
  const listenAyahLabel = document.getElementById('listenAyahLabel');
  const nextBannerBtn = document.getElementById('nextBannerBtn');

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

  function updateSaveButtonUI() {
    const saved = getSavedAyahs().some((item) => item.id === currentAyah.id);
    saveAyahBtn.classList.toggle('saved', saved);
    saveAyahLabel.textContent = saved ? 'محفوظة ✓' : 'حفظ';
  }

  function loadRandomBackground() {
    const randomSeed = Math.floor(Math.random() * 100000);
    const useCurated = Math.random() < 0.7;
    const imgUrl = useCurated
      ? scenicBackgrounds[Math.floor(Math.random() * scenicBackgrounds.length)]
      : `https://picsum.photos/seed/nature-${randomSeed}/1200/520`;

    bannerBgImg.classList.remove('loaded');
    const preloader = new Image();
    preloader.onload = () => {
      bannerBgImg.src = imgUrl;
      bannerBgImg.classList.add('loaded');
    };
    preloader.onerror = () => {
      bannerBgImg.src = `https://picsum.photos/seed/sky-${randomSeed}/1200/520`;
      bannerBgImg.classList.add('loaded');
    };
    preloader.src = imgUrl;
  }

  async function loadRandomQuranAyah() {
    stopAudio();
    loadRandomBackground();
    const randomNum = Math.floor(Math.random() * TOTAL_QURAN_AYAHS) + 1;

    try {
      const res = await fetch(`https://api.alquran.cloud/v1/ayah/${randomNum}/ar.alafasy`);
      if (!res.ok) throw new Error('Network error');
      const json = await res.json();
      const data = json.data;
      currentAyah = {
        id: `${data.surah.number}-${data.numberInSurah}`,
        text: `﴿ ${data.text} ﴾`,
        ref: `(${data.surah.name} : ${data.numberInSurah})`,
        audioUrl: data.audio
      };
    } catch {
      const fb = fallbackAyahs[Math.floor(Math.random() * fallbackAyahs.length)];
      currentAyah = { ...fb };
    }

    bannerAyahText.textContent = currentAyah.text;
    bannerAyahRef.textContent = currentAyah.ref;
    updateSaveButtonUI();
  }

  // تحميل آية وخلفية جديدة عند كل فتح للموقع
  loadRandomQuranAyah();
  nextBannerBtn.addEventListener('click', loadRandomQuranAyah);

  saveAyahBtn.addEventListener('click', () => {
    const list = getSavedAyahs();
    const exists = list.some((item) => item.id === currentAyah.id);
    const updated = exists
      ? list.filter((item) => item.id !== currentAyah.id)
      : [...list, currentAyah];
    localStorage.setItem('kon_saved_ayahs', JSON.stringify(updated));
    updateSaveButtonUI();
    showToast(exists ? 'تمت إزالة الآية من المحفوظات' : 'تم حفظ الآية في المفضلة ⭐');
  });

  listenAyahBtn.addEventListener('click', () => {
    if (currentAudio && !currentAudio.paused) {
      stopAudio();
      return;
    }
    stopAudio();
    currentAudio = new Audio(currentAyah.audioUrl);
    listenAyahLabel.textContent = 'إيقاف ⏸';
    currentAudio.play().catch(() => {
      listenAyahLabel.textContent = 'استماع';
      showToast('تعذّر تشغيل الصوت — تأكد من الاتصال بالإنترنت');
    });
    currentAudio.onended = () => {
      listenAyahLabel.textContent = 'استماع';
    };
  });

  // 4. نافذة خيارات المشاركة (واتساب، تيليجرام، إكس، نسخ، تحميل كصورة)
  const shareModal = document.getElementById('shareModal');
  const shareBackdrop = document.getElementById('shareBackdrop');
  const closeShareBtn = document.getElementById('closeShareBtn');
  const sharePreviewText = document.getElementById('sharePreviewText');
  const shareWhatsApp = document.getElementById('shareWhatsApp');
  const shareTelegram = document.getElementById('shareTelegram');
  const shareX = document.getElementById('shareX');
  const copyAyahBtn = document.getElementById('copyAyahBtn');
  const downloadAyahImgBtn = document.getElementById('downloadAyahImgBtn');

  function openShareModal() {
    const fullText = `${currentAyah.text}\n${currentAyah.ref}\n— تطبيق كن مع اللَّه\nhttps://kon-ma-allah.github.io/kon-ma-allah/`;
    const encoded = encodeURIComponent(fullText);

    sharePreviewText.textContent = `${currentAyah.text} — ${currentAyah.ref}`;
    shareWhatsApp.href = `https://wa.me/?text=${encoded}`;
    shareTelegram.href = `https://t.me/share/url?url=${encodeURIComponent('https://kon-ma-allah.github.io/kon-ma-allah/')}&text=${encodeURIComponent(currentAyah.text + '\n' + currentAyah.ref)}`;
    shareX.href = `https://twitter.com/intent/tweet?text=${encoded}`;

    shareModal.hidden = false;
    shareModal.setAttribute('aria-hidden', 'false');
    closeShareBtn.focus();
  }

  function closeShareModal() {
    shareAyahBtn.focus();
    shareModal.hidden = true;
    shareModal.setAttribute('aria-hidden', 'true');
  }

  shareAyahBtn.addEventListener('click', openShareModal);
  closeShareBtn.addEventListener('click', closeShareModal);
  shareBackdrop.addEventListener('click', closeShareModal);

  copyAyahBtn.addEventListener('click', async () => {
    const text = `${currentAyah.text}\n${currentAyah.ref}\n— تطبيق كن مع اللَّه`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('تم نسخ الآية بنجاح 📋');
      closeShareModal();
    } catch {
      showToast('تعذّر النسخ التلقائي');
    }
  });

  downloadAyahImgBtn.addEventListener('click', () => {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
    grad.addColorStop(0, '#0f192d');
    grad.addColorStop(0.5, '#1b2c4d');
    grad.addColorStop(1, '#0d1628');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.strokeStyle = '#e0b04b';
    ctx.lineWidth = 6;
    ctx.strokeRect(42, 42, 996, 996);

    ctx.fillStyle = '#e0b04b';
    ctx.font = 'bold 34px Cairo, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('كن مع اللَّه | ترَ اللَّه معك', 540, 130);

    // تقسيم نص الآية على أسطر
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px Amiri, serif';
    const words = currentAyah.text.split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 860) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);

    const startY = 540 - ((lines.length - 1) * 42);
    lines.forEach((l, i) => {
      ctx.fillText(l, 540, startY + i * 84);
    });

    ctx.fillStyle = '#e0b04b';
    ctx.font = 'bold 36px Cairo, sans-serif';
    ctx.fillText(currentAyah.ref, 540, startY + lines.length * 84 + 30);

    const link = document.createElement('a');
    link.download = `kon-ma-allah-${currentAyah.id}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    showToast('تم تحميل بطاقة الآية 🖼️');
    closeShareModal();
  });

  // 5. بطاقة رحلتك اليوم مع الله (الصلوات الخمس + الورد اليومي)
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
      journeyMotivation.textContent = 'ابدأ يومك بأول صلاة وذكر في وردك اليومي';
    } else if (count < total) {
      journeyMotivation.textContent = 'أحسنت! استمر، خطواتك اليوم في ميزان حسناتك 🌿';
    } else {
      journeyMotivation.textContent = 'ما شاء اللَّه! أكملت صلواتك ووردك اليومي كاملاً 🌷';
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

  // 6. وضع كبار السن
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

  // 7. مغيّر الألوان والمظهر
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