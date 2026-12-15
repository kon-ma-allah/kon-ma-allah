(function () {
  const DEFAULT_ACCENT = '#e0b04b';

  // 1. طي وفتح القائمة الجانبية على اللاب وحفظ الاختيار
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

  // تمييز العنصر النشط في القائمة الجانبية والشريط السفلي
  const allNavLinks = document.querySelectorAll('[data-nav]');
  allNavLinks.forEach((link) => {
    link.addEventListener('click', () => {
      const target = link.dataset.nav;
      allNavLinks.forEach((el) => {
        el.classList.toggle('active', el.dataset.nav === target);
      });
    });
  });

  // 2. الساعة والتاريخ الهجري والميلادي
  const liveClockEl = document.getElementById('liveClock');
  const hijriDateEl = document.getElementById('hijriDate');
  const gregorianDateEl = document.getElementById('gregorianDate');

  function updateDateTime() {
    const now = new Date();
    liveClockEl.textContent = now.toLocaleTimeString('ar-EG', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });

    try {
      hijriDateEl.textContent = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(now);
    } catch {
      hijriDateEl.textContent = '';
    }

    gregorianDateEl.textContent = new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(now);
  }

  updateDateTime();
  setInterval(updateDateTime, 1000);

  // 3. بطاقة إشراقة اليوم (ذكر أو سُنّة)
  const dailyQuotes = [
    '«أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ»',
    'سُنّة اليوم: الدعاء بين الأذان والإقامة لا يُردّ.',
    '«سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ» — كلمتان خفيفتان على اللسان ثقيلتان في الميزان.',
    'سُنّة اليوم: ركعتا الضحى صلاة الأوابين — ولو بركعتين خفيفتين.',
    '«وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا ۝ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ»',
    'سُنّة اليوم: قراءة سورة الملك كل ليلة قبل النوم.'
  ];
  let dailyIndex = 0;
  const dailyTextEl = document.getElementById('dailyText');
  document.getElementById('nextDailyBtn').addEventListener('click', () => {
    dailyIndex = (dailyIndex + 1) % dailyQuotes.length;
    dailyTextEl.textContent = dailyQuotes[dailyIndex];
  });

  // 4. وضع كبار السن وضِعاف البصر
  const seniorModeBtn = document.getElementById('seniorModeBtn');
  function applySeniorMode(enabled) {
    document.documentElement.classList.toggle('senior-mode', enabled);
    seniorModeBtn.setAttribute('aria-pressed', String(enabled));
    localStorage.setItem('kon_senior_mode', enabled ? '1' : '0');
  }

  applySeniorMode(localStorage.getItem('kon_senior_mode') === '1');
  seniorModeBtn.addEventListener('click', () => {
    const isNow = !document.documentElement.classList.contains('senior-mode');
    applySeniorMode(isNow);
  });

  // 5. مغيّر الألوان والمظهر (Theme Customizer)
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