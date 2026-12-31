(function () {
  const DEFAULT_ACCENT = '#e0b04b';
  const TOTAL_QURAN_AYAHS = 6236;

  // دالة مساعدة لتنسيق التاريخ المحلي YYYY-MM-DD
  function getLocalDateStr(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  // شاشة ترحيبية كاملة تظهر قبل التطبيق وتنتقل تلقائياً بعد 3 ثوانٍ
  const splashEl = document.getElementById('welcomeSplash');
  const skipSplashBtn = document.getElementById('skipSplashBtn');
  function hideSplash() {
    if (!splashEl || splashEl.dataset.hidden === '1') return;
    splashEl.dataset.hidden = '1';
    splashEl.classList.add('fade-out');
    setTimeout(() => { splashEl.style.display = 'none'; }, 420);
  }
  if (splashEl) {
    setTimeout(hideSplash, 3000);
    if (skipSplashBtn) skipSplashBtn.addEventListener('click', hideSplash);
  }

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

  // 1. طي وفتح القائمة الجانبية + التنقل بين الأقسام الجاهزة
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

  const allViews = document.querySelectorAll('.app-view');
  const allNavLinks = document.querySelectorAll('[data-nav]');

  function switchView(target) {
    const targetView = document.querySelector(`.app-view[data-view="${target}"]`);
    if (!targetView) {
      // قسم قيد البناء: نبقى في الرئيسية وننزل لقسم الأقسام أو نعرض إشعاراً لطيفاً
      if (target !== 'home') {
        showToast('هذا القسم قيد البناء في المراحل القادمة بإذن اللَّه 🌿');
      }
      return;
    }

    allViews.forEach((v) => {
      v.hidden = v.dataset.view !== target;
    });

    allNavLinks.forEach((el) => {
      if (!el.classList.contains('module-card')) {
        el.classList.toggle('active', el.dataset.nav === target);
      }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });

    if (target !== 'prayer' && window.KonPrayerModule && typeof window.KonPrayerModule.onHide === 'function') {
      window.KonPrayerModule.onHide();
    }
    if (target === 'prayer' && window.KonPrayerModule && typeof window.KonPrayerModule.onShow === 'function') {
      window.KonPrayerModule.onShow();
    }
  }

  allNavLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
          const target = link.dataset.nav;
      const targetView = document.querySelector(`.app-view[data-view="${target}"]`);
      if (targetView) {
        e.preventDefault();
        switchView(target);
      } else {
        switchView('home');
        showToast('هذا القسم قيد البناء في المراحل القادمة بإذن اللَّه 🌿');
      }
    });

    if (link.classList.contains('module-card')) {
      link.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          link.click();
        }
      });
    }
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
  let activeShareAyah = null;
  let currentAudio = null;

  const bannerBgImg = document.getElementById('bannerBgImg');
  const bannerAyahText = document.getElementById('bannerAyahText');
  const bannerAyahRef = document.getElementById('bannerAyahRef');
  const saveAyahBtn = document.getElementById('saveAyahBtn');
  const saveAyahLabel = document.getElementById('saveAyahLabel');
  const openFavsBtn = document.getElementById('openFavsBtn');
  const favCountBadge = document.getElementById('favCountBadge');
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

  function playAyahAudio(url, onEndCallback) {
    stopAudio();
    currentAudio = new Audio(url);
    currentAudio.play().catch(() => {
      showToast('تعذّر تشغيل الصوت — تأكد من الاتصال بالإنترنت');
      if (onEndCallback) onEndCallback();
    });
    currentAudio.onended = () => {
      if (onEndCallback) onEndCallback();
    };
  }

  function getSavedAyahs() {
    try {
      return JSON.parse(localStorage.getItem('kon_saved_ayahs') || '[]');
    } catch {
      return [];
    }
  }

  function updateSaveButtonUI() {
    const list = getSavedAyahs();
    const saved = list.some((item) => item.id === currentAyah.id);
    if (saveAyahBtn) saveAyahBtn.classList.toggle('saved', saved);
    if (saveAyahLabel) saveAyahLabel.textContent = saved ? 'محفوظة ✓' : 'حفظ';
    if (favCountBadge) if (favCountBadge) favCountBadge.textContent = String(list.length);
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

  loadRandomQuranAyah();
  nextBannerBtn.addEventListener('click', loadRandomQuranAyah);

  if (saveAyahBtn) saveAyahBtn.addEventListener('click', () => {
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
    listenAyahLabel.textContent = 'إيقاف ⏸';
    playAyahAudio(currentAyah.audioUrl, () => {
      listenAyahLabel.textContent = 'استماع';
    });
  });

  // 4. نافذة آياتي المحفوظة ⭐
  const favoritesModal = document.getElementById('favoritesModal');
  const favoritesBackdrop = document.getElementById('favoritesBackdrop');
  const closeFavoritesBtn = document.getElementById('closeFavoritesBtn');
  const favoritesListEl = document.getElementById('favoritesList');

  function renderFavoritesList() {
    const list = getSavedAyahs();
    favoritesListEl.innerHTML = '';

    if (list.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'fav-empty';
      empty.textContent = 'لم تحفظ أي آية بعد. اضغط على زر «⭐ حفظ» في لوحة آية اليوم لتجميع آياتك المفضلة هنا.';
      favoritesListEl.appendChild(empty);
      return;
    }

    list.slice().reverse().forEach((item) => {
      const card = document.createElement('div');
      card.className = 'fav-item';

      const textEl = document.createElement('p');
      textEl.className = 'fav-text';
      textEl.textContent = item.text;

      const refEl = document.createElement('p');
      refEl.className = 'fav-ref';
      refEl.textContent = item.ref;

      const actions = document.createElement('div');
      actions.className = 'fav-actions';

      const listenBtn = document.createElement('button');
      listenBtn.type = 'button';
      listenBtn.className = 'small-btn';
      listenBtn.textContent = '🔊 استماع';
      listenBtn.addEventListener('click', () => {
        playAyahAudio(item.audioUrl);
      });

      const shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'small-btn';
      shareBtn.textContent = '🔗 مشاركة';
      shareBtn.addEventListener('click', () => {
        closeFavoritesModal();
        openShareModal(item);
      });

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'small-btn';
      removeBtn.textContent = '🗑️ حذف';
      removeBtn.addEventListener('click', () => {
        const updated = getSavedAyahs().filter((a) => a.id !== item.id);
        localStorage.setItem('kon_saved_ayahs', JSON.stringify(updated));
        updateSaveButtonUI();
        renderFavoritesList();
        showToast('تمت إزالة الآية من المحفوظات');
      });

      actions.appendChild(listenBtn);
      actions.appendChild(shareBtn);
      actions.appendChild(removeBtn);

      card.appendChild(textEl);
      card.appendChild(refEl);
      card.appendChild(actions);
      favoritesListEl.appendChild(card);
    });
  }

  function openFavoritesModal() {
    renderFavoritesList();
    favoritesModal.hidden = false;
    favoritesModal.setAttribute('aria-hidden', 'false');
    closeFavoritesBtn.focus();
  }

  function closeFavoritesModal() {
    if (openFavsBtn) openFavsBtn.focus();
    favoritesModal.hidden = true;
    favoritesModal.setAttribute('aria-hidden', 'true');
  }

  if (openFavsBtn) openFavsBtn.addEventListener('click', openFavoritesModal);
  closeFavoritesBtn.addEventListener('click', closeFavoritesModal);
  favoritesBackdrop.addEventListener('click', closeFavoritesModal);

  // 5. شريط ماذا تشعر الآن؟
  const moodDatabase = {
    sad: {
      title: '😔 عند الحزن والهم',
      text: '﴿ لَا تَحْزَنْ إِنَّ اللَّهَ مَعَنَا ﴾',
      ref: '(سورة التوبة : 40)',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/009040.mp3',
      dua: 'اللَّهُمَّ إِنِّي عَبْدُكَ، ابْنُ عَبْدِكَ، ابْنُ أَمَتِكَ، نَاصِيَتِي بِيَدِكَ، مَاضٍ فِيَّ حُكْمُكَ، عَدْلٌ فِيَّ قَضَاؤُكَ، أَسْأَلُكَ أَنْ تَجْعَلَ الْقُرْآنَ رَبِيعَ قَلْبِي وَنُورَ صَدْرِي وَجَلَاءَ حُزْنِي وَذَهَابَ هَمِّي.',
      tip: '💡 تذكّر: معيّة اللَّه لا تتركك أبداً، وتوضأ وصلِّ ركعتين تبثّ فيهما شكواك إلى اللَّه.'
    },
    anxious: {
      title: '😰 عند القلق والتوتر',
      text: '﴿ أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ ﴾',
      ref: '(سورة الرعد : 28)',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/013028.mp3',
      dua: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ — اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ.',
      tip: '💡 خذ نفساً عميقاً وردد «لا إله إلا أنت سبحانك إني كنت من الظالمين» 10 مرات.'
    },
    happy: {
      title: '😊 عند السعادة والنعمة',
      text: '﴿ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ ﴾',
      ref: '(سورة إبراهيم : 7)',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/014007.mp3',
      dua: 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ، اللَّهُمَّ مَا أَصْبَحَ بِي مِنْ نِعْمَةٍ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ.',
      tip: '💡 قيّد النعمة بالشكر؛ اسجد سجدة شكر أو تصدّق اليوم ولو بالقليل.'
    },
    repent: {
      title: '🤲 عند التوبة وطلب المغفرة',
      text: '﴿ قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنفُسِهِمْ لَا تَقْنَطُوا مِن رَّحْمَةِ اللَّهِ ۚ إِنَّ اللَّهَ يَغْفِرُ الذُّنُوبَ جَمِيعًا ﴾',
      ref: '(سورة الزمر : 53)',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/039053.mp3',
      dua: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ.',
      tip: '💡 باب التوبة مفتوح الآن؛ إن الحسنات يذهبن السيئات، فأتبع الذنب بعمل صالح فوراً.'
    },
    confused: {
      title: '🤔 عند الحيرة وطلب الخيرة',
      text: '﴿ وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ ﴾',
      ref: '(سورة الطلاق : 3)',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/065003.mp3',
      dua: 'اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ، وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ، وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ، فَإِنَّكَ تَقْدِرُ وَلَا أَقْدِرُ، وَتَعْلَمُ وَلَا أَعْلَمُ، وَأَنْتَ عَلَّامُ الْغُيُوبِ.',
      tip: '💡 صلِّ ركعتي الاستخارة وخذ بالأسباب، ثم فوّض أمرك كله إلى اللَّه.'
    },
    tired: {
      title: '✨ عند الفتور وطلب الهمة',
      text: '﴿ وَالَّذِينَ جَاهَدُوا فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا ۚ وَإِنَّ اللَّهَ لَمَعَ الْمُحْسِنِينَ ﴾',
      ref: '(سورة العنكبوت : 69)',
      audioUrl: 'https://everyayah.com/data/Alafasy_128kbps/029069.mp3',
      dua: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ، اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلاً، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلاً.',
      tip: '💡 لا تنتظر الحماس لتبدأ؛ ابدأ بصفحة واحدة أو تسبيحة، فالقليل الدائم خير من كثير منقطع.'
    }
  };

  const moodChips = document.querySelectorAll('.mood-chip');
  const moodResult = document.getElementById('moodResult');
  const moodResultTitle = document.getElementById('moodResultTitle');
  const moodAyahText = document.getElementById('moodAyahText');
  const moodAyahRef = document.getElementById('moodAyahRef');
  const moodDuaText = document.getElementById('moodDuaText');
  const moodTipText = document.getElementById('moodTipText');
  const closeMoodBtn = document.getElementById('closeMoodBtn');
  const moodListenBtn = document.getElementById('moodListenBtn');
  const moodCopyBtn = document.getElementById('moodCopyBtn');
  let selectedMoodData = null;

  moodChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const key = chip.dataset.mood;
      const data = moodDatabase[key];
      if (!data) return;

      moodChips.forEach((c) => c.classList.toggle('active', c === chip));
      selectedMoodData = data;
      moodResultTitle.textContent = data.title;
      moodAyahText.textContent = data.text;
      moodAyahRef.textContent = data.ref;
      moodDuaText.textContent = data.dua;
      moodTipText.textContent = data.tip;
      moodResult.hidden = false;
    });
  });

  if (closeMoodBtn) closeMoodBtn.addEventListener('click', () => {
    if (moodResult) moodResult.hidden = true;
    moodChips.forEach((c) => c.classList.remove('active'));
  });

  if (moodListenBtn) moodListenBtn.addEventListener('click', () => {
    if (!selectedMoodData) return;
    playAyahAudio(selectedMoodData.audioUrl);
  });

  if (moodCopyBtn) moodCopyBtn.addEventListener('click', async () => {
    if (!selectedMoodData) return;
    const text = `${selectedMoodData.text}\n${selectedMoodData.ref}\n\n${selectedMoodData.dua}\n— تطبيق كن مع اللَّه`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('تم نسخ الآية والدعاء 📋');
    } catch {
      showToast('تعذّر النسخ التلقائي');
    }
  });

  // 6. نافذة خيارات المشاركة
  const shareModal = document.getElementById('shareModal');
  const shareBackdrop = document.getElementById('shareBackdrop');
  const closeShareBtn = document.getElementById('closeShareBtn');
  const sharePreviewText = document.getElementById('sharePreviewText');
  const shareWhatsApp = document.getElementById('shareWhatsApp');
  const shareTwitter = document.getElementById('shareTwitter');
  const shareX = document.getElementById('shareX');
  const shareFacebook = document.getElementById('shareFacebook');
  const shareInstagram = document.getElementById('shareInstagram');
  const shareTikTok = document.getElementById('shareTikTok');
  const copyAyahBtn = document.getElementById('copyAyahBtn');
  const downloadAyahImgBtn = document.getElementById('downloadAyahImgBtn');

  function openShareModal(ayahToShare) {
    if (!shareModal) return;
    activeShareAyah = ayahToShare || currentAyah;
    const pageUrl = 'https://kon-ma-allah.github.io/kon-ma-allah/';
    const fullText = `${activeShareAyah.text}\n${activeShareAyah.ref}\n— تطبيق كن مع اللَّه\n${pageUrl}`;
    const encoded = encodeURIComponent(fullText);

    if (sharePreviewText) sharePreviewText.textContent = `${activeShareAyah.text} — ${activeShareAyah.ref}`;
    if (shareWhatsApp) shareWhatsApp.href = `https://wa.me/?text=${encoded}`;
    if (shareTwitter) shareTwitter.href = `https://twitter.com/intent/tweet?text=${encoded}`;
    if (shareX) shareX.href = `https://x.com/intent/tweet?text=${encoded}`;
    if (shareFacebook) shareFacebook.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}&quote=${encodeURIComponent(activeShareAyah.text + ' ' + activeShareAyah.ref)}`;

    shareModal.hidden = false;
    shareModal.setAttribute('aria-hidden', 'false');
    if (closeShareBtn) closeShareBtn.focus();
  }

  function closeShareModal() {
    if (!shareModal) return;
    shareModal.hidden = true;
    shareModal.setAttribute('aria-hidden', 'true');
    if (shareAyahBtn) shareAyahBtn.focus();
  }

  if (shareAyahBtn) shareAyahBtn.addEventListener('click', () => openShareModal(currentAyah));
  if (closeShareBtn) closeShareBtn.addEventListener('click', closeShareModal);
  if (shareBackdrop) shareBackdrop.addEventListener('click', (ev) => { if (ev.target === shareBackdrop) closeShareModal(); });

  function buildCardCanvas(target, bgImgEl) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1080;
    const ctx = canvas.getContext('2d');

    if (bgImgEl && bgImgEl.width && bgImgEl.height) {
      const scale = Math.max(1080 / bgImgEl.width, 1080 / bgImgEl.height);
      const w = bgImgEl.width * scale;
      const h = bgImgEl.height * scale;
      ctx.drawImage(bgImgEl, (1080 - w) / 2, (1080 - h) / 2, w, h);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
      grad.addColorStop(0, '#0f192d');
      grad.addColorStop(1, '#1d3557');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1080, 1080);
    }

    // طبقة تظليل هادئة للحفاظ على وضوح الخلفية وإبراز النص
    ctx.fillStyle = 'rgba(8, 15, 28, 0.56)';
    ctx.fillRect(0, 0, 1080, 1080);

    ctx.strokeStyle = 'rgba(224, 176, 75, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, 984, 984);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 52px Amiri, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';

    const words = target.text.split(' ');
    const lines = [];
    let line = '';
    for (const word of words) {
      const testLine = line ? line + ' ' + word : word;
      if (ctx.measureText(testLine).width > 880) {
        lines.push(line);
        line = word;
      } else {
        line = testLine;
      }
    }
    if (line) lines.push(line);

    const startY = 520 - ((lines.length - 1) * 44);
    lines.forEach((l, i) => {
      ctx.fillText(l, 540, startY + i * 88);
    });

    ctx.fillStyle = '#e0b04b';
    ctx.font = 'bold 36px Cairo, sans-serif';
    ctx.fillText(target.ref, 540, startY + lines.length * 88 + 34);

    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = 'bold 24px Cairo, sans-serif';
    ctx.fillText('كن مع اللَّه | ترَ اللَّه معك', 540, 975);

    return canvas;
  }

  function exportCardWithBg(shareOnly = false, platformName = '') {
        const target = activeShareAyah || currentAyah;
    const finalize = (bgImgEl) => {
      const canvas = buildCardCanvas(target, bgImgEl);
      canvas.toBlob(async (blob) => {
        if (shareOnly && blob && navigator.share && navigator.canShare) {
          const file = new File([blob], `kon-ma-allah-${target.id}.png`, { type: 'image/png' });
          if (navigator.canShare({ files: [file] })) {
            try {
              await navigator.share({
                title: 'آية اليوم — كن مع اللَّه',
                text: `${target.text} ${target.ref}`,
                files: [file]
              });
              showToast(`تمت المشاركة عبر ${platformName || 'تطبيقاتك'} ✓`);
              closeShareModal();
              return;
            } catch {}
          }
        }
        try {
          const url = URL.createObjectURL(blob);
          const link = document.createElement('a');
          link.download = `kon-ma-allah-${target.id}.png`;
          link.href = url;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 3000);
          showToast(platformName ? `تم تحميل الصورة بالخلفية لرفعها على ${platformName} 📸` : 'تم تحميل بطاقة الآية بالخلفية 🖼️');
        } catch {
          showToast('تعذّر تحميل الصورة');
        }
        closeShareModal();
      }, 'image/png');
    };

    const src = bannerBgImg && bannerBgImg.src ? bannerBgImg.src : '';
    if (!src) {
      finalize(null);
      return;
    }
    showToast('جاري تجهيز الصورة بالخلفية...');
    const corsImg = new Image();
    corsImg.crossOrigin = 'anonymous';
    corsImg.onload = () => finalize(corsImg);
    corsImg.onerror = () => {
      if (bannerBgImg.complete && bannerBgImg.naturalWidth > 0) {
        finalize(bannerBgImg);
      } else {
        finalize(null);
      }
    };
    corsImg.src = src + (src.includes('?') ? '&' : '?') + 'vbg=' + Date.now();
  }

  if (shareInstagram) {
    shareInstagram.addEventListener('click', () => exportCardWithBg(true, 'إنستغرام'));
  }
  if (shareTikTok) {
    shareTikTok.addEventListener('click', () => exportCardWithBg(true, 'تيك توك'));
  }

  if (copyAyahBtn) {
    copyAyahBtn.addEventListener('click', async () => {
          const target = activeShareAyah || currentAyah;
      const text = `${target.text}\n${target.ref}\n— تطبيق كن مع اللَّه`;
      try {
        await navigator.clipboard.writeText(text);
        showToast('تم نسخ الآية بنجاح 📋');
        closeShareModal();
      } catch {
        showToast('تعذّر النسخ التلقائي');
      }
    });
  }

  if (downloadAyahImgBtn) {
    downloadAyahImgBtn.addEventListener('click', () => exportCardWithBg(true, 'المشاركة'));
  }

  // 7. بطاقة رحلتك اليوم مع الله
  const todayStr = getLocalDateStr();
  const todayKey = 'kon_habits_' + todayStr;
  const COMPLETED_DAYS_KEY = 'kon_completed_days';
  const habitButtons = document.querySelectorAll('.habit-chip');
  const habitsCountBadge = document.getElementById('habitsCountBadge');
  const streakBadge = document.getElementById('streakBadge');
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

  function getCompletedDays() {
    try {
      return JSON.parse(localStorage.getItem(COMPLETED_DAYS_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function syncTodayCompletion(isComplete) {
    const days = new Set(getCompletedDays());
    if (isComplete) {
      days.add(todayStr);
    } else {
      days.delete(todayStr);
    }
    localStorage.setItem(COMPLETED_DAYS_KEY, JSON.stringify([...days]));
  }

  function calculateStreak() {
    const days = new Set(getCompletedDays());
    let streak = 0;
    const cursor = new Date();
    if (!days.has(getLocalDateStr(cursor))) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while (days.has(getLocalDateStr(cursor))) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return streak;
  }

  function renderHabits(justCompleted = false) {
    if (!habitButtons.length) return;
    const doneList = getTodayHabits();
    const total = habitButtons.length;
    const count = doneList.length;
    const pct = Math.round((count / total) * 100);
    const isAllDone = count === total;

    syncTodayCompletion(isAllDone);
    const streak = calculateStreak();

    habitButtons.forEach((btn) => {
      btn.classList.toggle('done', doneList.includes(btn.dataset.habit));
    });

    if (habitsCountBadge) habitsCountBadge.textContent = `${count} / ${total}`;
    if (streakBadge) streakBadge.textContent = `🔥 ${streak} ${streak === 1 || streak === 2 || streak > 10 ? 'يوم' : 'أيام'} متتالية`;
    if (journeyBarFill) journeyBarFill.style.width = `${pct}%`;
    if (ringPercent) ringPercent.textContent = `${pct}%`;
    if (ringProgress) ringProgress.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - pct / 100));

    if (journeyMotivation) {
      if (count === 0) {
        journeyMotivation.textContent = 'ابدأ يومك بأول صلاة وذكر في وردك اليومي';
      } else if (count < total) {
        journeyMotivation.textContent = 'أحسنت! استمر، خطواتك اليوم في ميزان حسناتك 🌿';
      } else {
        journeyMotivation.textContent = 'ما شاء اللَّه! أكملت صلواتك ووردك اليومي كاملاً 🌷';
        if (justCompleted) {
          showToast(`ما شاء اللَّه! 🔥 سلسلتك الآن ${streak} يوم`);
        }
      }
    }
  }

  habitButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.habit;
      const doneList = getTodayHabits();
      const wasAllDone = doneList.length === habitButtons.length;
      const updated = doneList.includes(id)
        ? doneList.filter((item) => item !== id)
        : [...doneList, id];
      localStorage.setItem(todayKey, JSON.stringify(updated));
      const nowAllDone = updated.length === habitButtons.length;
      renderHabits(!wasAllDone && nowAllDone);
    });
  });

  renderHabits(false);

  // 8. وضع كبار السن
  const seniorModeBtn = document.getElementById('seniorModeBtn');
  function applySeniorMode(enabled) {
    document.documentElement.classList.toggle('senior-mode', enabled);
    seniorModeBtn.setAttribute('aria-pressed', String(enabled));
    localStorage.setItem('kon_senior_mode', enabled ? '1' : '0');
  }
  applySeniorMode(localStorage.getItem('kon_senior_mode') === '1');
  if (seniorModeBtn) seniorModeBtn.addEventListener('click', () => {
    applySeniorMode(!document.documentElement.classList.contains('senior-mode'));
  });

  // 9. مغيّر الألوان والمظهر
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

  if (themeBtn) themeBtn.addEventListener('click', openModal);
  if (closeModalBtn) closeModalBtn.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', (ev) => { if (ev.target === modalBackdrop) closeModal(); });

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


  // محوّل القوائم المنسدلة الاحترافي لجميع أقسام التطبيق
  function closeAllKonSelects(exceptEl) {
    document.querySelectorAll('.kon-select.open').forEach((el) => {
      if (el !== exceptEl) el.classList.remove('open');
    });
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.kon-select')) {
      closeAllKonSelects(null);
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeAllKonSelects(null);
  });

  function enhanceSelect(selectEl) {
    if (!selectEl || selectEl.dataset.konEnhanced === '1') return;
    selectEl.dataset.konEnhanced = '1';
    selectEl.classList.add('kon-native-select-hidden');

    const wrapper = document.createElement('div');
    wrapper.className = 'kon-select';
    selectEl.parentNode.insertBefore(wrapper, selectEl);
    wrapper.appendChild(selectEl);

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'kon-select-trigger';
    trigger.innerHTML = '<span class="kon-select-label"></span><span class="kon-select-chevron">▾</span>';
    wrapper.appendChild(trigger);

    const menu = document.createElement('div');
    menu.className = 'kon-select-menu';
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.className = 'kon-select-search';
    searchInput.placeholder = 'ابحث داخل القائمة...';
    const optionsBox = document.createElement('div');
    optionsBox.className = 'kon-select-options';
    menu.appendChild(searchInput);
    menu.appendChild(optionsBox);
    wrapper.appendChild(menu);

    const labelSpan = trigger.querySelector('.kon-select-label');

    function syncLabel() {
      const opt = selectEl.options[selectEl.selectedIndex];
      labelSpan.textContent = opt ? opt.textContent : 'اختر...';
    }

    function renderOptions(filter = '') {
      const q = filter.trim().toLowerCase();
      const allOpts = Array.from(selectEl.options);
      searchInput.hidden = allOpts.length <= 10;
      const matches = q
        ? allOpts.filter((o) => o.textContent.toLowerCase().includes(q))
        : allOpts;

      const MAX_SHOW = 150;
      const slice = matches.slice(0, MAX_SHOW);
      optionsBox.innerHTML = '';

      if (!slice.length) {
        const empty = document.createElement('div');
        empty.className = 'kon-select-more-hint';
        empty.textContent = 'لا توجد نتائج مطابقة';
        optionsBox.appendChild(empty);
        return;
      }

      slice.forEach((opt) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        const isSel = opt.value === selectEl.value;
        btn.className = 'kon-select-option' + (isSel ? ' selected' : '');
        btn.innerHTML = `<span>${opt.textContent}</span>${isSel ? '<span>✓</span>' : ''}`;
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          selectEl.value = opt.value;
          selectEl.dispatchEvent(new Event('change', { bubbles: true }));
          syncLabel();
          wrapper.classList.remove('open');
        });
        optionsBox.appendChild(btn);
      });

      if (matches.length > MAX_SHOW) {
        const hint = document.createElement('div');
        hint.className = 'kon-select-more-hint';
        hint.textContent = `يتم عرض أول ${MAX_SHOW} عنصر — استخدم البحث أعلاه للوصول للباقي (${matches.length})`;
        optionsBox.appendChild(hint);
      }
    }

    trigger.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const willOpen = !wrapper.classList.contains('open');
      closeAllKonSelects(wrapper);
      if (willOpen) {
        searchInput.value = '';
        renderOptions('');
        wrapper.classList.add('open');
        if (!searchInput.hidden) {
          setTimeout(() => searchInput.focus(), 20);
        }
      } else {
        wrapper.classList.remove('open');
      }
    });

    searchInput.addEventListener('click', (ev) => ev.stopPropagation());
    searchInput.addEventListener('input', () => renderOptions(searchInput.value));

    selectEl.addEventListener('change', syncLabel);

    // مزامنة تلقائية عند تغيير القيمة برمجياً أو تحديث الخيارات ديناميكياً
    const nativeDesc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
    if (nativeDesc && nativeDesc.set) {
      Object.defineProperty(selectEl, 'value', {
        get() { return nativeDesc.get.call(this); },
        set(v) {
          nativeDesc.set.call(this, v);
          syncLabel();
        }
      });
    }

    const optObserver = new MutationObserver(() => {
      syncLabel();
      if (wrapper.classList.contains('open')) renderOptions(searchInput.value);
    });
    optObserver.observe(selectEl, { childList: true, subtree: true, attributes: true });

    syncLabel();
  }

  function enhanceAllSelects(root = document) {
    root.querySelectorAll('select').forEach(enhanceSelect);
  }

  const domObserver = new MutationObserver((mutations) => {
    mutations.forEach((m) => {
      m.addedNodes.forEach((node) => {
        if (node.nodeType === 1) {
          if (node.tagName === 'SELECT') enhanceSelect(node);
          else if (node.querySelectorAll) enhanceAllSelects(node);
        }
      });
    });
  });

  enhanceAllSelects(document);
  domObserver.observe(document.body, { childList: true, subtree: true });

  // ==============================================================
  // مركز التحكم الشخصي، البحث الشامل، مساعد البداية، والجولة التعريفية
  // ==============================================================
  const LAST_SECTION_KEY = 'kon_last_section_v1';
  const ONBOARD_DONE_KEY = 'kon_onboard_done_v1';
  const USER_GOAL_KEY = 'kon_user_goal_v1';
  const TOURED_KEY = 'kon_toured_sections_v1';

  const SECTION_LABELS = {
    home: 'الرئيسية',
    quran: 'المصحف والختمة',
    listen: 'الاستماع للقرآن',
    tarteel: 'التلاوة الذكية',
    adhkar: 'الأذكار والمسبحة',
    prayer: 'الصلاة والقبلة',
    traveler: 'قسم المسافر',
    reels: 'صانع الفيديوهات'
  };

  const SECTION_TOURS = {
    quran: {
      title: '📖 المصحف الشريف وخطط الختمة',
      items: [
        '<strong>ما هذه الميزة؟</strong> مصحف المدينة (604 صفحات) مع التفسير، نطق الكلمات، ونظام خطط الختمة.',
        '<strong>ماذا تفعل به؟</strong> اقرأ، ابحث عن أي آية، احفظ العلامات والملاحظات، وتابع ختمتك اليومية.',
        '<strong>كيف تبدأ؟</strong> اسحب الصفحة يميناً أو يساراً للتقليب أو اختر سورة/جزء من الشريط العلوي.'
      ]
    },
    listen: {
      title: '🎧 الاستماع للقرآن الكريم',
      items: [
        '<strong>ما هذه الميزة؟</strong> مكتبة صوتية لقراء متعددين وإذاعات مباشرة مع مشغل مصغر مستمر.',
        '<strong>ماذا تفعل به؟</strong> استمع للسور، كرر الآيات للحفظ، واضبط مؤقت النوم.',
        '<strong>كيف تبدأ؟</strong> اختر القارئ والسورة أو الإذاعة ثم اضغط تشغيل.'
      ]
    },
    tarteel: {
      title: '🎙️ التلاوة الذكية',
      items: [
        '<strong>ما هذه الميزة؟</strong> مساعد تلاوة صوتي لمتابعة قراءتك وتحديد موضع السورة.',
        '<strong>ماذا تفعل به؟</strong> درّب نفسك على القراءة وحسّن استمراريتك.',
        '<strong>كيف تبدأ؟</strong> اضغط «ابدأ التلاوة» واسمح للميكروفون عند الطلب.'
      ]
    },
    adhkar: {
      title: '📿 الأذكار والمسبحة والمحاسبة والزكاة',
      items: [
        '<strong>ما هذه الميزة؟</strong> أذكار الصباح والمساء والحج والعمرة مع مسبحة إلكترونية وحاسبة زكاة.',
        '<strong>ماذا تفعل به؟</strong> واظب على أذكارك اليومية واحسب زكاتك بسهولة.',
        '<strong>كيف تبدأ؟</strong> اختر فئة الأذكار أو افتح المسبحة وابدأ العد.'
      ]
    },
    prayer: {
      title: '🕌 مواقيت الصلاة والقبلة',
      items: [
        '<strong>ما هذه الميزة؟</strong> مواقيت الصلاة الدقيقة واتجاه القبلة حسب موقعك.',
        '<strong>ماذا تفعل به؟</strong> تعرف على وقت الصلاة القادمة واتجاه القبلة بدقة.',
        '<strong>كيف تبدأ؟</strong> فعّل الموقع أو اختر مدينتك.'
      ]
    },
    traveler: {
      title: '✈️ مساعد السفر الإسلامي العالمي',
      items: [
        '<strong>ما هذه الميزة؟</strong> لوحة المسافر الذكية، وضع السفر، صلاة الطائرة، المساجد، والمطاعم الحلال.',
        '<strong>ماذا تفعل به؟</strong> حافظ على عبادتك في أي مدينة حول العالم حتى بدون إنترنت.',
        '<strong>كيف تبدأ؟</strong> فعّل «وضع السفر» أو اختر التبويب المناسب لرحلتك.'
      ]
    },
    reels: {
      title: '🎬 صانع الفيديوهات والريلز الدينية',
      items: [
        '<strong>ما هذه الميزة؟</strong> تصميم مقاطع تلاوة أو أدعية جاهزة للنشر مجاناً.',
        '<strong>ماذا تفعل به؟</strong> اختر الآيات، الخلفية، الخط، والقارئ، ثم صدّر فيديو أو صورة.',
        '<strong>كيف تبدأ؟</strong> اختر السورة والآيات ثم اضغط «معاينة» أو «إنشاء وتحميل الفيديو».'
      ]
    }
  };

  const SEARCH_INDEX = [
    { label: 'المصحف الشريف (604 صفحات)', tag: 'القرآن الكريم', nav: 'quran' },
    { label: 'خطط الختمة ورفيق الختمة', tag: 'القرآن الكريم', nav: 'quran' },
    { label: 'البحث في آيات القرآن', tag: 'القرآن الكريم', nav: 'quran' },
    { label: 'الاستماع للقرآن الكريم', tag: 'القرآن الكريم', nav: 'listen' },
    { label: 'التلاوة الذكية', tag: 'القرآن الكريم', nav: 'tarteel' },
    { label: 'أذكار الصباح والمساء', tag: 'العبادة اليومية', nav: 'adhkar' },
    { label: 'المسبحة الإلكترونية', tag: 'العبادة اليومية', nav: 'adhkar' },
    { label: 'حاسبة الزكاة ومحاسبة النفس', tag: 'العبادة اليومية', nav: 'adhkar' },
    { label: 'مواقيت الصلاة والأذان', tag: 'العبادة اليومية', nav: 'prayer' },
    { label: 'اتجاه القبلة', tag: 'العبادة اليومية', nav: 'prayer' },
    { label: 'وضع السفر ومواقيت الطائرة', tag: 'خدمات المسلم', nav: 'traveler' },
    { label: 'أقرب المساجد والمصليات', tag: 'خدمات المسلم', nav: 'traveler' },
    { label: 'دليل المطاعم الحلال', tag: 'خدمات المسلم', nav: 'traveler' },
    { label: 'حقيبة المسافر وأذكار السفر', tag: 'خدمات المسلم', nav: 'traveler' },
    { label: 'صانع الفيديوهات والريلز الدينية', tag: 'خدمات المسلم', nav: 'reels' },
    { label: 'رحلتك اليوم مع اللَّه (الصلوات والورد)', tag: 'الرئيسية', nav: 'home', jumpHabits: true }
  ];



  function maybeShowSectionTour(target) {
    const tour = SECTION_TOURS[target];
    if (!tour) return;
    let toured = [];
    try { toured = JSON.parse(localStorage.getItem(TOURED_KEY) || '[]'); } catch {}
    if (toured.includes(target)) return;
    toured.push(target);
    try { localStorage.setItem(TOURED_KEY, JSON.stringify(toured)); } catch {}

    const modal = document.getElementById('sectionTourModal');
    const titleEl = document.getElementById('tourTitle');
    const bodyEl = document.getElementById('tourBody');
    if (!modal || !titleEl || !bodyEl) return;
    titleEl.textContent = tour.title;
    bodyEl.innerHTML = tour.items.map((line) => `<p style="margin:0 0 0.45rem;">• ${line}</p>`).join('');
    modal.hidden = false;
  }

  // تتبع آخر قسم وجولة تعريفية
  const origSwitchView = switchView;
  switchView = function (target) {
    origSwitchView(target);
    try { localStorage.setItem(LAST_SECTION_KEY, target); } catch {}
      if (target !== 'home') maybeShowSectionTour(target);
  };
  window.KonApp = window.KonApp || {};

  // البحث الشامل
  const gSearchInput = document.getElementById('globalSearchInput');
  const gSearchResults = document.getElementById('globalSearchResults');
  if (gSearchInput && gSearchResults) {
    gSearchInput.addEventListener('input', () => {
      const q = gSearchInput.value.trim().toLowerCase();
      if (!q) { gSearchResults.hidden = true; return; }
      const matches = SEARCH_INDEX.filter((item) => item.label.toLowerCase().includes(q) || item.tag.toLowerCase().includes(q));
      gSearchResults.hidden = false;
      gSearchResults.innerHTML = matches.length
        ? matches.map((m, i) => `<button type="button" class="home-gsearch-item" data-gidx="${i}"><span>${m.label}</span><small style="color:var(--accent);">${m.tag}</small></button>`).join('')
        : '<div style="padding:0.5rem; font-size:0.84rem; color:var(--text-muted);">لا توجد نتائج مطابقة — جرّب كلمة أخرى.</div>';

      gSearchResults.querySelectorAll('.home-gsearch-item').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = matches[Number(btn.dataset.gidx)];
          gSearchResults.hidden = true;
          gSearchInput.value = '';
          if (!item) return;
          if (item.jumpHabits) {
            switchView('home');
            switchView('adhkar');
          } else {
            switchView(item.nav);
          }
        });
      });
    });

    document.addEventListener('click', (e) => {
      if (!gSearchResults.contains(e.target) && e.target !== gSearchInput) {
        gSearchResults.hidden = true;
      }
    });
  }


  // أزرار المتابعة وابدأ يومك مع الله
  const resumeBtn = document.getElementById('homeResumeReadBtn');
  if (resumeBtn) resumeBtn.onclick = () => switchView('quran');
  const openKhatmaBtn = document.getElementById('homeOpenKhatmaBtn');
  if (openKhatmaBtn) openKhatmaBtn.onclick = () => switchView('quran');

  const startDayBtn = document.getElementById('startDayWithAllahBtn');
  const dailyPathCard = document.getElementById('dailyPathCard');
  const closeDailyPathBtn = document.getElementById('closeDailyPathBtn');
  if (startDayBtn && dailyPathCard) {
    startDayBtn.onclick = () => { dailyPathCard.hidden = !dailyPathCard.hidden; };
  }
  if (closeDailyPathBtn && dailyPathCard) {
    closeDailyPathBtn.onclick = () => { dailyPathCard.hidden = true; };
  }

  // مساعد البداية لأول مرة
  const onboardModal = document.getElementById('onboardingModal');
  const openOnboardBtn = document.getElementById('openOnboardingBtn');
  const skipOnboardBtn = document.getElementById('skipOnboardingBtn');
  if (openOnboardBtn && onboardModal) openOnboardBtn.onclick = () => { onboardModal.hidden = false; };
  if (skipOnboardBtn && onboardModal) {
    skipOnboardBtn.onclick = () => {
      localStorage.setItem(ONBOARD_DONE_KEY, '1');
      onboardModal.hidden = true;
    };
  }
  document.querySelectorAll('.onboard-choice').forEach((ch) => {
    ch.onclick = () => {
      localStorage.setItem(USER_GOAL_KEY, ch.dataset.goal);
      localStorage.setItem(ONBOARD_DONE_KEY, '1');
      onboardModal.hidden = true;
          showToast('تم تخصيص اختصاراتك في الصفحة الرئيسية ✓');
    };
  });
  if (onboardModal && !localStorage.getItem(ONBOARD_DONE_KEY)) {
    onboardModal.hidden = false;
  }

  const closeTourBtn = document.getElementById('closeTourBtn');
  const tourModal = document.getElementById('sectionTourModal');
  if (closeTourBtn && tourModal) closeTourBtn.onclick = () => { tourModal.hidden = true; };



  // نظام أيقونات Duotone الموحد لجميع الأقسام
  const DUOTONE_SVGS = {
    home: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path class="duotone-secondary" d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H5.5A1.5 1.5 0 0 1 4 19v-8.5z"/><path class="duotone-primary" d="M3 10.5L12 3l9 7.5V19a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 19v-8.5z"/><path class="duotone-primary" d="M9.5 20.5v-6h5v6"/></svg>',
    bookOpen: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path class="duotone-secondary" d="M12 6.5c-2.5-1.8-6.5-2-9.5-1v13c3-1 7-.8 9.5 1 2.5-1.8 6.5-2 9.5-1v-13c-3-1-7-.8-9.5 1z"/><path class="duotone-primary" d="M12 6.5v13"/><path class="duotone-primary" d="M2.5 5.5c3-1 7-.8 9.5 1 2.5-1.8 6.5-2 9.5-1v13c-3-1-7-.8-9.5 1-2.5-1.8-6.5-2-9.5-1v-13z"/></svg>',
    bookPage: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path class="duotone-secondary" d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path class="duotone-primary" d="M6 3h8l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path class="duotone-primary" d="M14 3v4h4M8 12h8M8 16h5"/></svg>',
    calendarCheck: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect class="duotone-secondary" x="3" y="5" width="18" height="16" rx="2.5"/><rect class="duotone-primary" x="3" y="5" width="18" height="16" rx="2.5"/><path class="duotone-primary" d="M8 3v4M16 3v4M3 10h18M9.5 15.5l2 2 3.5-3.5"/></svg>',
    headphones: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect class="duotone-secondary" x="3" y="12" width="4" height="7" rx="2"/><rect class="duotone-secondary" x="17" y="12" width="4" height="7" rx="2"/><path class="duotone-primary" d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect class="duotone-primary" x="3" y="12" width="4" height="7" rx="2"/><rect class="duotone-primary" x="17" y="12" width="4" height="7" rx="2"/></svg>',
    mosque: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path class="duotone-secondary" d="M6 12c0-3.2 6-7.5 6-7.5s6 4.3 6 7.5v8H6v-8z"/><path class="duotone-primary" d="M4 20h16M6 20v-8c0-3.2 6-7.5 6-7.5s6 4.3 6 7.5v8"/><path class="duotone-primary" d="M10 20v-4a2 2 0 0 1 4 0v4"/></svg>',
    mic: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect class="duotone-secondary" x="9" y="3" width="6" height="11" rx="3"/><rect class="duotone-primary" x="9" y="3" width="6" height="11" rx="3"/><path class="duotone-primary" d="M5 11a7 7 0 0 0 14 0M12 18v3M8.5 21h7"/></svg>',
    sparkles: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path class="duotone-secondary" d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3z"/><path class="duotone-primary" d="M12 3l1.8 4.2L18 9l-4.2 1.8L12 15l-1.8-4.2L6 9l4.2-1.8L12 3zM19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z"/></svg>',
    radio: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect class="duotone-secondary" x="3" y="8" width="18" height="12" rx="3"/><rect class="duotone-primary" x="3" y="8" width="18" height="12" rx="3"/><path class="duotone-primary" d="M6 8l10-4M14 14h3M14 17h3"/><circle class="duotone-primary" cx="8.5" cy="14" r="2.2"/></svg>',
    listMusic: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><rect class="duotone-secondary" x="3" y="5" width="12" height="14" rx="2"/><path class="duotone-primary" d="M4 7h10M4 12h7M4 17h7M17 16V7l4-1.5V14"/><circle class="duotone-primary" cx="15.5" cy="16.5" r="2"/></svg>',
    heart: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path class="duotone-secondary" d="M12 20.5s-7.5-4.7-9.2-9C1.5 8 3.6 4.5 7.4 4.5c2 0 3.6 1 4.6 2.5 1-1.5 2.6-2.5 4.6-2.5 3.8 0 5.9 3.5 4.6 7-1.7 4.3-9.2 9-9.2 9z"/><path class="duotone-primary" d="M12 20.5s-7.5-4.7-9.2-9C1.5 8 3.6 4.5 7.4 4.5c2 0 3.6 1 4.6 2.5 1-1.5 2.6-2.5 4.6-2.5 3.8 0 5.9 3.5 4.6 7-1.7 4.3-9.2 9-9.2 9z"/></svg>',
    clock: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle class="duotone-secondary" cx="12" cy="12" r="9"/><circle class="duotone-primary" cx="12" cy="12" r="9"/><path class="duotone-primary" d="M12 7v5l3.5 2"/></svg>',
    compass: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle class="duotone-secondary" cx="12" cy="12" r="9"/><circle class="duotone-primary" cx="12" cy="12" r="9"/><polygon class="duotone-primary" points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    volume: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><polygon class="duotone-secondary" points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><polygon class="duotone-primary" points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path class="duotone-primary" d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    moon: '<svg class="duotone-icon" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path class="duotone-secondary" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/><path class="duotone-primary" d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
  };

  // شريط تنقل سفلي يتكيف مع القسم الحالي
  const bottomNav = document.querySelector('.bottom-nav');
  const defaultBottomHtml = bottomNav ? bottomNav.innerHTML : '';

  function syncSectionBottomNav(sectionKey) {
    if (!bottomNav) return;
    if (sectionKey === 'quran') {
      bottomNav.innerHTML = `
        <button type="button" class="bottom-item" data-qbar="home">${DUOTONE_SVGS.home}<span class="bottom-label">الرئيسية</span></button>
        <button type="button" class="bottom-item active" data-qbar="surahs">${DUOTONE_SVGS.bookOpen}<span class="bottom-label">قائمة السور</span></button>
        <button type="button" class="bottom-item" data-qbar="mushaf">${DUOTONE_SVGS.bookPage}<span class="bottom-label">صفحة المصحف</span></button>
        <button type="button" class="bottom-item" data-qbar="khatma">${DUOTONE_SVGS.calendarCheck}<span class="bottom-label">الختمة</span></button>
      `;
      bottomNav.querySelectorAll('[data-qbar]').forEach((btn) => {
        btn.addEventListener('click', () => {
          bottomNav.querySelectorAll('[data-qbar]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          const act = btn.dataset.qbar;
          if (act === 'home') {
            switchView('home');
          } else if (window.KonQuran && typeof window.KonQuran.setMode === 'function') {
            window.KonQuran.setMode(act);
          }
        });
      });
    } else if (sectionKey === 'listen') {
      bottomNav.innerHTML = `
        <button type="button" class="bottom-item" data-lbar="home">${DUOTONE_SVGS.home}<span class="bottom-label">الرئيسية</span></button>
        <button type="button" class="bottom-item active" data-lbar="reciters">${DUOTONE_SVGS.headphones}<span class="bottom-label">القراء</span></button>
        <button type="button" class="bottom-item" data-lbar="radios">${DUOTONE_SVGS.radio}<span class="bottom-label">الراديو</span></button>
        <button type="button" class="bottom-item" data-lbar="library">${DUOTONE_SVGS.listMusic}<span class="bottom-label">قوائمي</span></button>
        <button type="button" class="bottom-item" data-lbar="favorites">${DUOTONE_SVGS.heart}<span class="bottom-label">المفضلة</span></button>
      `;
      bottomNav.querySelectorAll('[data-lbar]').forEach((btn) => {
        btn.addEventListener('click', () => {
          bottomNav.querySelectorAll('[data-lbar]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          const act = btn.dataset.lbar;
          if (act === 'home') {
            switchView('home');
          } else if (window.KonListen && typeof window.KonListen.setPanel === 'function') {
            window.KonListen.setPanel(act === 'favorites' ? 'library' : act);
          }
        });
      });
    } else if (sectionKey === 'prayer') {
      const curTab = (window.KonPrayerModule && typeof window.KonPrayerModule.getTab === 'function')
        ? window.KonPrayerModule.getTab()
        : 'timings';
      bottomNav.innerHTML = `
        <button type="button" class="bottom-item" data-pbar="home">${DUOTONE_SVGS.home}<span class="bottom-label">الرئيسية</span></button>
        <button type="button" class="bottom-item ${curTab === 'timings' ? 'active' : ''}" data-pbar="timings">${DUOTONE_SVGS.clock}<span class="bottom-label">المواقيت</span></button>
        <button type="button" class="bottom-item ${curTab === 'qibla' ? 'active' : ''}" data-pbar="qibla">${DUOTONE_SVGS.compass}<span class="bottom-label">القبلة</span></button>
        <button type="button" class="bottom-item ${curTab === 'adhan' ? 'active' : ''}" data-pbar="adhan">${DUOTONE_SVGS.volume}<span class="bottom-label">الأذان</span></button>
        <button type="button" class="bottom-item ${curTab === 'qiyam' ? 'active' : ''}" data-pbar="qiyam">${DUOTONE_SVGS.moon}<span class="bottom-label">قيام الليل</span></button>
      `;
      bottomNav.querySelectorAll('[data-pbar]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const act = btn.dataset.pbar;
          if (act === 'home') {
            switchView('home');
            return;
          }
          bottomNav.querySelectorAll('[data-pbar]').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          if (window.KonPrayerModule && typeof window.KonPrayerModule.setTab === 'function') {
            window.KonPrayerModule.setTab(act);
          }
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      });
    } else {
      bottomNav.innerHTML = `
        <a href="#home" class="bottom-item ${sectionKey === 'home' ? 'active' : ''}" data-nav="home">${DUOTONE_SVGS.home}<span class="bottom-label">الرئيسية</span></a>
        <a href="#quran" class="bottom-item ${sectionKey === 'quran' ? 'active' : ''}" data-nav="quran">${DUOTONE_SVGS.bookOpen}<span class="bottom-label">المصحف</span></a>
        <a href="#listen" class="bottom-item ${sectionKey === 'listen' ? 'active' : ''}" data-nav="listen">${DUOTONE_SVGS.headphones}<span class="bottom-label">الاستماع</span></a>
        <a href="#prayer" class="bottom-item ${sectionKey === 'prayer' ? 'active' : ''}" data-nav="prayer">${DUOTONE_SVGS.mosque}<span class="bottom-label">الصلاة</span></a>
        <a href="#tarteel" class="bottom-item ${sectionKey === 'tarteel' ? 'active' : ''}" data-nav="tarteel">${DUOTONE_SVGS.mic}<span class="bottom-label">التلاوة</span></a>
      `;
      bottomNav.querySelectorAll('[data-nav]').forEach((link) => {
        link.addEventListener('click', (e) => {
          const t = link.dataset.nav;
          if (document.querySelector(`.app-view[data-view="${t}"]`)) {
            e.preventDefault();
            switchView(t);
          }
        });
      });
    }
  }

  const prevSwitch = switchView;
  switchView = function (target) {
    prevSwitch(target);
    syncSectionBottomNav(target);
  };

  // واجهة عامة للوحدات المستقلة
  window.KonApp = {
    showToast,
    switchView,
    enhanceAllSelects,
    syncSectionBottomNav
  };
})();



// ==================== قسم المهام اليومية (Daily Tasks) ====================
(function () {
  const TASKS_KEY = 'kon_daily_tasks_v1';
  const DEFAULT_TASKS = [
    { id: 't1', title: 'ورد القرآن اليومي', done: false },
    { id: 't2', title: 'أذكار الصباح والمساء', done: false },
    { id: 't3', title: 'الصلوات الخمس في وقتها', done: false },
    { id: 't4', title: 'صدقة أو كلمة طيبة', done: false },
  ];

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function loadTasks() {
    try {
      const parsed = JSON.parse(localStorage.getItem(TASKS_KEY) || '{}');
      if (parsed.date === todayStr() && Array.isArray(parsed.items) && parsed.items.length) {
        return parsed.items;
      }
    } catch (_) {}
    return DEFAULT_TASKS.map((x) => ({ ...x }));
  }

  let tasks = loadTasks();

  function saveTasks() {
    try {
      localStorage.setItem(TASKS_KEY, JSON.stringify({ date: todayStr(), items: tasks }));
    } catch (_) {}
  }

  function renderTasks() {
    const host = document.getElementById('konTasksRoot') || document.querySelector('[data-tasks-root]');
    if (!host) return;
    const doneCount = tasks.filter((t) => t.done).length;
    host.innerHTML = `
      <section class="kon-tasks-card" style="margin:1rem 0;padding:1rem;border-radius:16px;border:1px solid var(--border-color,rgba(148,163,184,0.28));background:var(--bg-card,#111827);color:var(--text-main,#f8fafc);">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:0.5rem;margin-bottom:0.75rem;">
          <h3 style="margin:0;font-size:1.1rem;">المهام اليومية</h3>
          <span style="font-size:0.85rem;padding:0.2rem 0.65rem;border-radius:999px;background:rgba(234,179,8,0.16);color:#facc15;">${doneCount} / ${tasks.length}</span>
        </div>
        <div style="display:grid;gap:0.5rem;">
          ${tasks.map((t) => `
            <label style="display:flex;align-items:center;gap:0.6rem;padding:0.65rem 0.8rem;border-radius:12px;border:1px solid var(--border-color,rgba(148,163,184,0.2));cursor:pointer;">
              <input type="checkbox" data-task-id="${t.id}" ${t.done ? 'checked' : ''} />
              <span style="${t.done ? 'text-decoration:line-through;opacity:0.65;' : ''}">${t.title}</span>
            </label>
          `).join('')}
        </div>
        <form id="konAddTaskForm" style="display:flex;gap:0.5rem;margin-top:0.75rem;">
          <input type="text" id="konNewTaskInput" placeholder="أضف مهمة جديدة..." required style="flex:1;padding:0.55rem 0.75rem;border-radius:10px;border:1px solid var(--border-color,#334155);background:transparent;color:inherit;" />
          <button type="submit" style="padding:0.55rem 0.9rem;border-radius:10px;border:none;background:#eab308;color:#0d172a;font-weight:700;cursor:pointer;">إضافة</button>
        </form>
      </section>
    `;
    host.querySelectorAll('[data-task-id]').forEach((cb) => {
      cb.addEventListener('change', () => {
        const id = cb.dataset.taskId;
        tasks = tasks.map((t) => (t.id === id ? { ...t, done: cb.checked } : t));
        saveTasks();
        renderTasks();
      });
    });
    const form = document.getElementById('konAddTaskForm');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const inp = document.getElementById('konNewTaskInput');
        const title = inp ? inp.value.trim() : '';
        if (!title) return;
        tasks.push({ id: 't_' + Date.now(), title, done: false });
        saveTasks();
        renderTasks();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderTasks);
  } else {
    renderTasks();
  }

  window.KonDailyTasks = { render: renderTasks };
})();

(function fixAyahOfDayListen() {
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button, a');
    if (!btn) return;
    const label = (btn.textContent || '').trim();
    const inAyahCard = btn.closest('[class*="ayah"], [id*="ayah"], .verse-card, .daily-ayah, .hero-ayah');
    const isListenBtn = btn.dataset.action === 'listen-ayah' || btn.id === 'listenAyahBtn' || (inAyahCard && /استماع/.test(label));
    if (!isListenBtn) return;

    // Prevent accidental view/page navigation when clicking listen inside Ayah of the Day
    if (btn.tagName === 'A' || btn.getAttribute('href')) {
      e.preventDefault();
    }
    e.stopImmediatePropagation();

    let audio = document.getElementById('konAyahAudioPlayer');
    if (!audio) {
      audio = document.createElement('audio');
      audio.id = 'konAyahAudioPlayer';
      audio.preload = 'none';
      document.body.appendChild(audio);
    }
    const surah = Number(btn.dataset.surah || (inAyahCard && inAyahCard.dataset.surah) || 114);
    const ayah = Number(btn.dataset.ayah || (inAyahCard && inAyahCard.dataset.ayah) || 3);
    const sPad = String(surah).padStart(3, '0');
    const aPad = String(ayah).padStart(3, '0');
    const srcUrl = btn.dataset.audioUrl || `https://everyayah.com/data/Alafasy_128kbps/${sPad}${aPad}.mp3`;

    if (!audio.paused && audio.dataset.currentKey === `${sPad}${aPad}`) {
      audio.pause();
      btn.classList.remove('is-playing');
      return;
    }
    audio.dataset.currentKey = `${sPad}${aPad}`;
    audio.src = srcUrl;
    btn.classList.add('is-playing');
    audio.play().catch(() => {});
    audio.onended = () => btn.classList.remove('is-playing');
  }, true);
})();

(function blockPostListenNav() {
  let guardUntil = 0;
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('button, a');
    if (!btn) return;
    const label = (btn.textContent || '').trim();
    const inAyahCard = btn.closest('[class*="ayah"], [id*="ayah"], .verse-card, .daily-ayah, .hero-ayah');
    if (btn.dataset.action === 'listen-ayah' || btn.id === 'listenAyahBtn' || (inAyahCard && /استماع/.test(label))) {
      guardUntil = Date.now() + 1800;
    }
  }, true);

  const origPush = history.pushState;
  history.pushState = function (...args) {
    if (Date.now() < guardUntil) return;
    return origPush.apply(this, args);
  };
  window.addEventListener('hashchange', (e) => {
    if (Date.now() < guardUntil) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
})();