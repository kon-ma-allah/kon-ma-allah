/* قسم مواقيت الصلاة والأذان والقبلة — ملف مستقل (prayer.js) */
(function () {
  const container = document.getElementById('view-prayer');
  if (!container) return;

  // 13 طريقة حساب معتمدة مع زوايا الفجر والعشاء ظاهرة
  const CALCULATION_METHODS = [
    { id: 4, name: 'أم القرى (مكة المكرمة)', fajr: '18.5°', isha: '90 دقيقة بعد المغرب' },
    { id: 5, name: 'الهيئة المصرية العامة للمساحة', fajr: '19.5°', isha: '17.5°' },
    { id: 3, name: 'رابطة العالم الإسلامي', fajr: '18°', isha: '17°' },
    { id: 2, name: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)', fajr: '15°', isha: '15°' },
    { id: 1, name: 'جامعة العلوم الإسلامية بكراتشي', fajr: '18°', isha: '18°' },
    { id: 8, name: 'منطقة الخليج', fajr: '19.5°', isha: '90 دقيقة بعد المغرب' },
    { id: 9, name: 'دولة الكويت', fajr: '18°', isha: '17.5°' },
    { id: 10, name: 'دولة قطر', fajr: '18°', isha: '90 دقيقة بعد المغرب' },
    { id: 11, name: 'مجلس سنغافورة (MUIS)', fajr: '20°', isha: '18°' },
    { id: 12, name: 'اتحاد المنظمات الإسلامية بفرنسا', fajr: '12°', isha: '12°' },
    { id: 13, name: 'رئاسة الشؤون الدينية التركية (ديانت)', fajr: '18°', isha: '17°' },
    { id: 14, name: 'الإدارة الدينية لمسلمي روسيا', fajr: '16°', isha: '15°' },
    { id: 7, name: 'معهد الجيوفيزياء بجامعة طهران', fajr: '17.7°', isha: '14°' }
  ];

  const QUICK_CITIES = [
    { label: 'مكة المكرمة', city: 'Makkah', country: 'Saudi Arabia', lat: 21.4225, lng: 39.8262 },
    { label: 'المدينة المنورة', city: 'Madinah', country: 'Saudi Arabia', lat: 24.4672, lng: 39.6111 },
    { label: 'القاهرة', city: 'Cairo', country: 'Egypt', lat: 30.0444, lng: 31.2357 },
    { label: 'جدة', city: 'Jeddah', country: 'Saudi Arabia', lat: 21.5433, lng: 39.1728 },
    { label: 'الرياض', city: 'Riyadh', country: 'Saudi Arabia', lat: 24.7136, lng: 46.6753 },
    { label: 'دبي', city: 'Dubai', country: 'UAE', lat: 25.2048, lng: 55.2708 },
    { label: 'إسطنبول', city: 'Istanbul', country: 'Turkey', lat: 41.0082, lng: 28.9784 },
    { label: 'لندن', city: 'London', country: 'UK', lat: 51.5072, lng: -0.1276 }
  ];

  const PRAYER_SLOTS = [
    { key: 'Fajr', name: 'الفجر', icon: '🌄' },
    { key: 'Sunrise', name: 'الشروق', icon: '☀️' },
    { key: 'Dhuhr', name: 'الظهر', icon: '🌞' },
    { key: 'Asr', name: 'العصر', icon: '🌤️' },
    { key: 'Maghrib', name: 'المغرب', icon: '🌅' },
    { key: 'Isha', name: 'العشاء', icon: '🌙' }
  ];

  // قائمة مبدئية مضمونة لأصوات الأذان (تُدمج مع مكتبة 200+ أذان من GitHub/jsDelivr)
  const BASE_ADHAN_TRACKS = [
    {
      name: 'علي بن أحمد ملا — الحرم المكي',
      url: 'https://cdn.jsdelivr.net/gh/Kiwifu/adhan-mp3@main/' + encodeURIComponent('Ali_Ibn_Ahmad_Mala_1_-_Al_Haram_Al_Maki_(علي_بن_أحمد_ملا_-_الحرم_المكي).mp3')
    },
    { name: 'أذان الدوحة — الفجر (قطر)', url: 'https://archive.org/download/adhan.recordings.from.doha.qatar/Adhan_Doha_Qatar_01_Fajr_Adhan.mp3' },
    { name: 'أذان الدوحة — العصر (قطر)', url: 'https://archive.org/download/adhan.recordings.from.doha.qatar/Adhan_Doha_Qatar_03_Asr_Adhan.mp3' },
    { name: 'أذان الدوحة — المغرب (قطر)', url: 'https://archive.org/download/adhan.recordings.from.doha.qatar/Adhan_Doha_Qatar_04_Maghrib_Adhan.mp3' },
    { name: 'أذان الدوحة — العشاء (قطر)', url: 'https://archive.org/download/adhan.recordings.from.doha.qatar/Adhan_Doha_Qatar_05_Isha_Adhan.mp3' },
    ...Array.from({ length: 21 }, (_, idx) => ({
      name: `أذان مختار رقم ${idx + 1} (IslamCan)`,
      url: `https://www.islamcan.com/audio/adhan/azan${idx + 1}.mp3`
    }))
  ];

  let adhanLibrary = [...BASE_ADHAN_TRACKS];

  // حالة القسم المحفوظة
  const defaultState = {
    city: 'Makkah',
    country: 'Saudi Arabia',
    displayLabel: 'مكة المكرمة، السعودية',
    lat: 21.4225,
    lng: 39.8262,
    method: 4,
    school: 0,
    selectedAdhanUrl: BASE_ADHAN_TRACKS[0].url,
    offsets: { Fajr: 0, Sunrise: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 }
  };

  let state = loadState();
  let rawTimings = null;
  let countdownTimer = null;
  let adhanAudio = null;
  let compassActive = false;

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem('kon_prayer_settings') || 'null');
      if (!saved) return { ...defaultState };
      return {
        ...defaultState,
        ...saved,
        offsets: { ...defaultState.offsets, ...(saved.offsets || {}) }
      };
    } catch {
      return { ...defaultState };
    }
  }

  function saveState() {
    localStorage.setItem('kon_prayer_settings', JSON.stringify(state));
  }

  function toast(msg) {
    if (window.KonApp && typeof window.KonApp.showToast === 'function') {
      window.KonApp.showToast(msg);
    }
  }

  // بناء واجهة القسم
  container.innerHTML = `
    <div class="prayer-page-header">
      <div class="prayer-page-title">
        <h2>🕌 مواقيت الصلاة والأذان والقبلة</h2>
        <p>13 طريقة حساب فلكية معتمدة، تعديل يدوي دقيق، الثلث الأخير من الليل، مكتبة +200 صوت أذان، وبوصلة القبلة</p>
      </div>
      <button type="button" class="back-home-btn" id="prayerBackHomeBtn">🏠 العودة للرئيسية</button>
    </div>

    <section class="prayer-controls-card" aria-label="إعدادات الموقع وطريقة الحساب">
      <div class="location-row">
        <input type="text" id="prayerCityInput" class="prayer-input" placeholder="المدينة (مثال: Cairo أو جدة)" />
        <input type="text" id="prayerCountryInput" class="prayer-input" placeholder="الدولة (مثال: Egypt أو السعودية)" />
        <button type="button" id="prayerSearchBtn" class="prayer-btn prayer-btn-accent">🔍 عرض المواقيت</button>
        <button type="button" id="prayerGpsBtn" class="prayer-btn">📍 موقعي (GPS)</button>
      </div>

      <div class="quick-cities" id="quickCitiesBar">
        <span class="quick-cities-label">مدن سريعة:</span>
      </div>

      <div class="method-row">
        <div class="field-group">
          <label for="calcMethodSelect">طريقة الحساب الفلكية (13 طريقة):</label>
          <select id="calcMethodSelect" class="prayer-select"></select>
        </div>
        <div class="field-group">
          <label for="schoolSelect">مذهب صلاة العصر:</label>
          <select id="schoolSelect" class="prayer-select">
            <option value="0">الجمهور (الشافعي، المالكي، الحنبلي)</option>
            <option value="1">الحنفي</option>
          </select>
        </div>
      </div>

      <div class="angles-badge-box">
        <span id="anglesInfoText" class="angles-info">زوايا الحساب: ...</span>
        <span id="prayerLocationStatus" class="location-status">الموقع الحالي: ...</span>
      </div>
    </section>

    <section class="next-prayer-hero" aria-label="الصلاة القادمة">
      <div class="next-prayer-info">
        <span class="next-tag">⏳ الصلاة القادمة</span>
        <div id="nextPrayerName" class="next-name">--</div>
        <div id="nextPrayerAt" class="next-time-sub">الموعد: --:--</div>
      </div>
      <div class="countdown-box">
        <span class="countdown-label">المتبقي على الأذان</span>
        <div id="nextPrayerCountdown" class="countdown-timer">--:--:--</div>
      </div>
    </section>

    <section class="timings-card" aria-label="مواقيت الصلوات اليوم">
      <div class="timings-head">
        <h3>🕒 مواقيت اليوم والتعديل اليدوي</h3>
        <div class="modified-counter-bar">
          <span id="modifiedTimesCounter" class="modified-pill">⚙️ مواقيت معدّلة يدوياً: 0</span>
          <button type="button" id="resetOffsetsBtn" class="small-btn">إعادة ضبط الدقائق</button>
        </div>
      </div>
      <div id="timingsGrid" class="timings-grid"></div>
    </section>

    <div class="prayer-extras-grid">
      <section class="extra-card" aria-label="منتصف الليل والثلث الأخير">
        <h3>🌌 منتصف الليل والثلث الأخير</h3>
        <div class="night-times-list">
          <div class="night-row">
            <strong>منتصف الليل الشرعي</strong>
            <span id="midnightVal" class="night-time-val">--:--</span>
          </div>
          <div class="night-row">
            <strong>بداية الثلث الأخير (قيام الليل)</strong>
            <span id="lastThirdVal" class="night-time-val">--:--</span>
          </div>
        </div>
        <p class="night-hadith">
          «ينزلُ ربُّنا تبارك وتعالى كلَّ ليلةٍ إلى السماءِ الدنيا حين يبقَى ثُلُثُ الليلِ الآخِرُ يقولُ: مَن يدعوني فأستجيبَ له»
        </p>
      </section>

      <section class="extra-card" aria-label="فاحص صوت الأذان">
        <h3>🔔 مكتبة وفاحص صوت الأذان</h3>
        <div class="adhan-library-meta">
          <span>ابحث باسم المؤذن أو المسجد أو البلد:</span>
          <span id="adhanCountPill" class="adhan-count-pill">جارٍ التحميل...</span>
        </div>
        <input type="text" id="adhanSearchInput" class="prayer-input" placeholder="ابحث: العفاسي، الحرم، المنشاوي، مصر..." />
        <div class="field-group">
          <label for="adhanVoiceSelect">اختر صوت الأذان للاختبار:</label>
          <select id="adhanVoiceSelect" class="prayer-select"></select>
        </div>
        <div class="troubleshooter-checks">
          <div class="check-row">
            <span>دعم تشغيل الصوت بالمتصفح</span>
            <span id="audioSupportStatus" class="check-status check-ok">جاهز ✓</span>
          </div>
          <div class="check-row">
            <span>إذن إشعارات المتصفح</span>
            <span id="notifPermStatus" class="check-status check-warn">بانتظار الفحص</span>
          </div>
        </div>
        <div class="adhan-actions">
          <button type="button" id="testAdhanBtn" class="prayer-btn prayer-btn-accent">🔊 اختبار صوت الأذان</button>
          <button type="button" id="enableNotifBtn" class="prayer-btn">🔔 تفعيل الإشعارات</button>
        </div>
      </section>

      <section class="extra-card" aria-label="اتجاه القبلة">
        <h3>🧭 بوصلة القبلة التفاعلية</h3>
        <div class="qibla-compass-wrap">
          <svg class="qibla-svg" viewBox="0 0 220 220" role="img" aria-label="بوصلة اتجاه القبلة">
            <circle cx="110" cy="110" r="102" fill="var(--bg-card)" stroke="var(--border-color)" stroke-width="3" />
            <circle cx="110" cy="110" r="88" fill="none" stroke="var(--border-color)" stroke-dasharray="4 6" stroke-width="1.5" />
            <text x="110" y="25" text-anchor="middle" fill="var(--accent)" font-size="13" font-weight="800">ش</text>
            <text x="110" y="203" text-anchor="middle" fill="var(--text-muted)" font-size="12" font-weight="700">ج</text>
            <text x="196" y="114" text-anchor="middle" fill="var(--text-muted)" font-size="12" font-weight="700">ق</text>
            <text x="24" y="114" text-anchor="middle" fill="var(--text-muted)" font-size="12" font-weight="700">غ</text>

            <g id="qiblaNeedleGroup" class="qibla-dial">
              <polygon points="110,34 119,110 110,98 101,110" fill="var(--accent)" />
              <polygon points="110,186 117,110 110,120 103,110" fill="var(--text-muted)" opacity="0.55" />
              <circle cx="110" cy="110" r="8" fill="var(--accent)" />
              <text x="110" y="54" text-anchor="middle" font-size="16">🕋</text>
            </g>
          </svg>

          <div class="qibla-stats">
            <span id="qiblaAnglePill" class="qibla-stat-pill">الزاوية: --°</span>
            <span id="qiblaDistPill" class="qibla-stat-pill">المسافة لمكة: -- كم</span>
          </div>

          <button type="button" id="liveCompassBtn" class="prayer-btn">🧭 تفعيل البوصلة الحية (للموبايل)</button>
          <p id="qiblaNote" class="qibla-note">يشير السهم الذهبي نحو الكعبة المشرفة نسبةً إلى الشمال الجغرافي.</p>
        </div>
      </section>
    </div>
  `;

  // مراجع العناصر
  const cityInput = document.getElementById('prayerCityInput');
  const countryInput = document.getElementById('prayerCountryInput');
  const searchBtn = document.getElementById('prayerSearchBtn');
  const gpsBtn = document.getElementById('prayerGpsBtn');
  const quickCitiesBar = document.getElementById('quickCitiesBar');
  const calcMethodSelect = document.getElementById('calcMethodSelect');
  const schoolSelect = document.getElementById('schoolSelect');
  const anglesInfoText = document.getElementById('anglesInfoText');
  const locationStatus = document.getElementById('prayerLocationStatus');
  const timingsGrid = document.getElementById('timingsGrid');
  const modifiedCounterEl = document.getElementById('modifiedTimesCounter');
  const resetOffsetsBtn = document.getElementById('resetOffsetsBtn');
  const nextPrayerNameEl = document.getElementById('nextPrayerName');
  const nextPrayerAtEl = document.getElementById('nextPrayerAt');
  const nextPrayerCountdownEl = document.getElementById('nextPrayerCountdown');
  const midnightValEl = document.getElementById('midnightVal');
  const lastThirdValEl = document.getElementById('lastThirdVal');
  const testAdhanBtn = document.getElementById('testAdhanBtn');
  const enableNotifBtn = document.getElementById('enableNotifBtn');
  const adhanVoiceSelect = document.getElementById('adhanVoiceSelect');
  const adhanSearchInput = document.getElementById('adhanSearchInput');
  const adhanCountPill = document.getElementById('adhanCountPill');
  const notifPermStatus = document.getElementById('notifPermStatus');
  const qiblaNeedleGroup = document.getElementById('qiblaNeedleGroup');
  const qiblaAnglePill = document.getElementById('qiblaAnglePill');
  const qiblaDistPill = document.getElementById('qiblaDistPill');
  const liveCompassBtn = document.getElementById('liveCompassBtn');
  const qiblaNote = document.getElementById('qiblaNote');
  const backHomeBtn = document.getElementById('prayerBackHomeBtn');

  backHomeBtn.addEventListener('click', () => {
    if (window.KonApp && typeof window.KonApp.switchView === 'function') {
      window.KonApp.switchView('home');
    }
  });

  // تعبئة قائمة الـ 13 طريقة حساب مع الزوايا
  CALCULATION_METHODS.forEach((m) => {
    const opt = document.createElement('option');
    opt.value = String(m.id);
    opt.textContent = `${m.name} (الفجر ${m.fajr} • العشاء ${m.isha})`;
    calcMethodSelect.appendChild(opt);
  });

  // تعبئة أزرار المدن السريعة
  QUICK_CITIES.forEach((c) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'city-chip';
    btn.textContent = c.label;
    btn.addEventListener('click', () => {
      state.city = c.city;
      state.country = c.country;
      state.displayLabel = c.label;
      state.lat = c.lat;
      state.lng = c.lng;
      cityInput.value = c.city;
      countryInput.value = c.country;
      saveState();
      fetchTimingsByCity();
      updateQiblaStatic();
    });
    quickCitiesBar.appendChild(btn);
  });

  // تنسيق اسم المؤذن من اسم الملف
  function formatAdhanLabel(filename) {
    const noExt = filename.replace(/\.mp3$/i, '');
    const arabicMatch = noExt.match(/\(([^)]+)\)/);
    const englishPart = noExt.replace(/\([^)]*\)/g, '').replace(/_/g, ' ').replace(/\s*-\s*/g, ' - ').trim();
    if (arabicMatch && /[\u0600-\u06FF]/.test(arabicMatch[1])) {
      const arName = arabicMatch[1].replace(/_/g, ' ').replace(/\s*-\s*/g, ' — ').trim();
      return englishPart ? `${arName} (${englishPart})` : arName;
    }
    return englishPart || noExt;
  }

  function renderAdhanSelect(filterText = '') {
    const q = filterText.trim().toLowerCase();
    const filtered = q
      ? adhanLibrary.filter((item) => item.name.toLowerCase().includes(q))
      : adhanLibrary;

    adhanVoiceSelect.innerHTML = '';
    if (filtered.length === 0) {
      const opt = document.createElement('option');
      opt.value = '';
      opt.textContent = 'لا توجد نتائج مطابقة للبحث';
      adhanVoiceSelect.appendChild(opt);
    } else {
      filtered.forEach((item) => {
        const opt = document.createElement('option');
        opt.value = item.url;
        opt.textContent = item.name;
        adhanVoiceSelect.appendChild(opt);
      });
      if (filtered.some((i) => i.url === state.selectedAdhanUrl)) {
        adhanVoiceSelect.value = state.selectedAdhanUrl;
      }
    }

    adhanCountPill.textContent = `${filtered.length} صوت أذان`;
  }

  async function loadExpandedAdhanLibrary() {
    renderAdhanSelect();
    const CACHE_KEY = 'kon_adhan_library_v1';
    const CACHE_TS_KEY = 'kon_adhan_library_ts';
    const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

    try {
      const cached = localStorage.getItem(CACHE_KEY);
      const ts = Number(localStorage.getItem(CACHE_TS_KEY) || 0);
      if (cached && Date.now() - ts < SEVEN_DAYS) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          adhanLibrary = [...parsed, ...BASE_ADHAN_TRACKS.slice(1)];
          renderAdhanSelect(adhanSearchInput.value);
          return;
        }
      }

      const res = await fetch('https://api.github.com/repos/Kiwifu/adhan-mp3/contents');
      if (!res.ok) throw new Error('GitHub API limit');
      const files = await res.json();
      const mp3List = files
        .filter((f) => f.type === 'file' && /\.mp3$/i.test(f.name))
        .map((f) => ({
          name: formatAdhanLabel(f.name),
          url: `https://cdn.jsdelivr.net/gh/Kiwifu/adhan-mp3@main/${encodeURIComponent(f.name)}`
        }));

      if (mp3List.length > 0) {
        localStorage.setItem(CACHE_KEY, JSON.stringify(mp3List));
        localStorage.setItem(CACHE_TS_KEY, String(Date.now()));
        adhanLibrary = [...mp3List, ...BASE_ADHAN_TRACKS.slice(1)];
        renderAdhanSelect(adhanSearchInput.value);
      }
    } catch {
      // في حال عدم توفر GitHub API تبقى القائمة الأساسية شغالة بسلاسة
      renderAdhanSelect(adhanSearchInput.value);
    }
  }

  adhanSearchInput.addEventListener('input', () => {
    renderAdhanSelect(adhanSearchInput.value);
  });

  adhanVoiceSelect.addEventListener('change', () => {
    if (adhanVoiceSelect.value) {
      state.selectedAdhanUrl = adhanVoiceSelect.value;
      saveState();
    }
  });

  function syncControlsFromState() {
    cityInput.value = state.city;
    countryInput.value = state.country;
    calcMethodSelect.value = String(state.method);
    schoolSelect.value = String(state.school);
    updateMethodInfoBanner();
  }

  function updateMethodInfoBanner() {
    const methodObj = CALCULATION_METHODS.find((m) => m.id === Number(state.method)) || CALCULATION_METHODS[0];
    anglesInfoText.textContent = `طريقة الحساب: ${methodObj.name} — زاوية الفجر: ${methodObj.fajr} | العشاء: ${methodObj.isha}`;
    locationStatus.textContent = `الموقع: ${state.displayLabel}`;
  }

  // أدوات الوقت
  function parseHHMM(timeStr) {
    const clean = String(timeStr).split(' ')[0];
    const [h, m] = clean.split(':').map(Number);
    return h * 60 + m;
  }

  function formatMinutesTo12H(totalMinutes) {
    const normalized = ((totalMinutes % 1440) + 1440) % 1440;
    const h24 = Math.floor(normalized / 60);
    const m = normalized % 60;
    const period = h24 >= 12 ? 'م' : 'ص';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  }

  function getAdjustedMinutes(key) {
    if (!rawTimings || !rawTimings[key]) return 0;
    return parseHHMM(rawTimings[key]) + (state.offsets[key] || 0);
  }

  // حساب منتصف الليل والثلث الأخير
  function renderNightTimes() {
    if (!rawTimings) return;
    const maghrib = getAdjustedMinutes('Maghrib');
    let fajr = getAdjustedMinutes('Fajr');
    if (fajr <= maghrib) fajr += 1440;

    const nightDuration = fajr - maghrib;
    const midnight = maghrib + Math.round(nightDuration / 2);
    const lastThird = fajr - Math.round(nightDuration / 3);

    midnightValEl.textContent = formatMinutesTo12H(midnight);
    lastThirdValEl.textContent = formatMinutesTo12H(lastThird);
  }

  // تحديد الصلاة القادمة وتشغيل العداد
  function updateCountdown() {
    if (!rawTimings) return;
    const now = new Date();
    const nowSeconds = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

    const ordered = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    let nextKey = null;
    let diffSeconds = 0;

    for (const key of ordered) {
      const targetSec = getAdjustedMinutes(key) * 60;
      if (targetSec > nowSeconds) {
        nextKey = key;
        diffSeconds = targetSec - nowSeconds;
        break;
      }
    }

    if (!nextKey) {
      nextKey = 'Fajr';
      diffSeconds = (getAdjustedMinutes('Fajr') + 1440) * 60 - nowSeconds;
    }

    const slotMeta = PRAYER_SLOTS.find((s) => s.key === nextKey);
    nextPrayerNameEl.textContent = slotMeta ? `${slotMeta.icon} ${slotMeta.name}` : nextKey;
    nextPrayerAtEl.textContent = `الموعد: ${formatMinutesTo12H(getAdjustedMinutes(nextKey))}`;

    const hrs = Math.floor(diffSeconds / 3600);
    const mins = Math.floor((diffSeconds % 3600) / 60);
    const secs = diffSeconds % 60;
    nextPrayerCountdownEl.textContent =
      `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

    document.querySelectorAll('.prayer-slot').forEach((el) => {
      el.classList.toggle('is-next', el.dataset.key === nextKey);
    });
  }

  // رسم بطاقات الصلوات الـ 6 مع التعديل اليدوي وعداد المواقيت المعدّلة
  function renderTimingsGrid() {
    if (!rawTimings) return;
    timingsGrid.innerHTML = '';

    let modifiedCount = 0;
    PRAYER_SLOTS.forEach((slot) => {
      const offset = state.offsets[slot.key] || 0;
      if (offset !== 0) modifiedCount += 1;

      const card = document.createElement('div');
      card.className = 'prayer-slot';
      card.dataset.key = slot.key;

      const offsetText = offset === 0 ? '' : (offset > 0 ? `+${offset} دقيقة` : `${offset} دقيقة`);

      card.innerHTML = `
        <span class="slot-icon">${slot.icon}</span>
        <span class="slot-name">${slot.name}</span>
        <span class="slot-time">${formatMinutesTo12H(getAdjustedMinutes(slot.key))}</span>
        <span class="slot-offset-badge">${offsetText}</span>
        <div class="slot-adjust">
          <button type="button" class="adj-btn" data-act="minus" title="إنقاص دقيقة">-</button>
          <span class="adj-label">تعديل</span>
          <button type="button" class="adj-btn" data-act="plus" title="زيادة دقيقة">+</button>
        </div>
      `;

      card.querySelector('[data-act="minus"]').addEventListener('click', () => {
        state.offsets[slot.key] = (state.offsets[slot.key] || 0) - 1;
        saveState();
        renderTimingsGrid();
        renderNightTimes();
        updateCountdown();
      });

      card.querySelector('[data-act="plus"]').addEventListener('click', () => {
        state.offsets[slot.key] = (state.offsets[slot.key] || 0) + 1;
        saveState();
        renderTimingsGrid();
        renderNightTimes();
        updateCountdown();
      });

      timingsGrid.appendChild(card);
    });

    modifiedCounterEl.textContent = `⚙️ مواقيت معدّلة يدوياً: ${modifiedCount}`;
    renderNightTimes();
    updateCountdown();
  }

  // جلب المواقيت من AlAdhan API
  async function fetchTimingsByCity() {
    updateMethodInfoBanner();
    try {
      const url = `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(state.city)}&country=${encodeURIComponent(state.country)}&method=${state.method}&school=${state.school}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('API Error');
      const json = await res.json();
      rawTimings = json.data.timings;
      if (json.data.meta && json.data.meta.latitude) {
        state.lat = json.data.meta.latitude;
        state.lng = json.data.meta.longitude;
        saveState();
        updateQiblaStatic();
      }
      localStorage.setItem('kon_prayer_cache', JSON.stringify(rawTimings));
      renderTimingsGrid();
    } catch {
      const cached = localStorage.getItem('kon_prayer_cache');
      if (cached) {
        rawTimings = JSON.parse(cached);
        renderTimingsGrid();
        toast('تم عرض آخر مواقيت محفوظة (وضع عدم الاتصال)');
      } else {
        rawTimings = { Fajr: '05:12', Sunrise: '06:34', Dhuhr: '12:15', Asr: '15:25', Maghrib: '17:50', Isha: '19:20' };
        renderTimingsGrid();
        toast('تعذّر جلب المواقيت — تأكد من اسم المدينة أو الإنترنت');
      }
    }
  }

  async function fetchTimingsByCoords(lat, lng) {
    state.lat = lat;
    state.lng = lng;
    state.displayLabel = `موقعك الحالي (${lat.toFixed(2)}, ${lng.toFixed(2)})`;
    saveState();
    updateMethodInfoBanner();
    updateQiblaStatic();

    try {
      const url = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lng}&method=${state.method}&school=${state.school}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('API Error');
      const json = await res.json();
      rawTimings = json.data.timings;
      localStorage.setItem('kon_prayer_cache', JSON.stringify(rawTimings));
      renderTimingsGrid();
      toast('تم تحديث المواقيت حسب موقعك الدقيق 📍');
    } catch {
      toast('تعذّر جلب المواقيت بالإحداثيات');
    }
  }

  // أحداث التحكم
  searchBtn.addEventListener('click', () => {
    const cityVal = cityInput.value.trim();
    const countryVal = countryInput.value.trim();
    if (!cityVal || !countryVal) {
      toast('اكتب اسم المدينة والدولة أولاً');
      return;
    }
    state.city = cityVal;
    state.country = countryVal;
    state.displayLabel = `${cityVal}، ${countryVal}`;
    saveState();
    fetchTimingsByCity();
  });

  gpsBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      toast('المتصفح لا يدعم تحديد الموقع التلقائي');
      return;
    }
    toast('جارٍ تحديد موقعك...');
    navigator.geolocation.getCurrentPosition(
      (pos) => fetchTimingsByCoords(pos.coords.latitude, pos.coords.longitude),
      () => toast('لم يتم السماح بالوصول للموقع — يمكنك كتابة مدينتك يدوياً')
    );
  });

  calcMethodSelect.addEventListener('change', () => {
    state.method = Number(calcMethodSelect.value);
    saveState();
    fetchTimingsByCity();
  });

  schoolSelect.addEventListener('change', () => {
    state.school = Number(schoolSelect.value);
    saveState();
    fetchTimingsByCity();
  });

  resetOffsetsBtn.addEventListener('click', () => {
    state.offsets = { Fajr: 0, Sunrise: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 };
    saveState();
    renderTimingsGrid();
    toast('تمت إعادة ضبط جميع التعديلات اليدوية ✓');
  });

  // فاحص صوت الأذان وتنبيهات المتصفح
  function updateNotifStatusUI() {
    if (!('Notification' in window)) {
      notifPermStatus.textContent = 'غير مدعومة بهذا المتصفح';
      notifPermStatus.className = 'check-status check-warn';
      return;
    }
    if (Notification.permission === 'granted') {
      notifPermStatus.textContent = 'مفعّلة ✓';
      notifPermStatus.className = 'check-status check-ok';
    } else if (Notification.permission === 'denied') {
      notifPermStatus.textContent = 'مرفوضة من الإعدادات ✕';
      notifPermStatus.className = 'check-status check-warn';
    } else {
      notifPermStatus.textContent = 'تحتاج موافقتك';
      notifPermStatus.className = 'check-status check-warn';
    }
  }

  function playFallbackChime() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(659.25, ctx.currentTime + 0.4);
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.2);
    } catch {
      // ignore
    }
  }

  testAdhanBtn.addEventListener('click', () => {
    if (adhanAudio && !adhanAudio.paused) {
      adhanAudio.pause();
      adhanAudio = null;
      testAdhanBtn.textContent = '🔊 اختبار صوت الأذان';
      return;
    }
    const trackUrl = adhanVoiceSelect.value || BASE_ADHAN_TRACKS[0].url;
    adhanAudio = new Audio(trackUrl);
    testAdhanBtn.textContent = '⏹️ إيقاف الاختبار';
    adhanAudio.play().catch(() => {
      playFallbackChime();
      testAdhanBtn.textContent = '🔊 اختبار صوت الأذان';
      toast('تعذّر تحميل هذا الملف الآن — جرب صوتاً آخر أو تأكد من الإنترنت');
    });
    adhanAudio.onended = () => {
      testAdhanBtn.textContent = '🔊 اختبار صوت الأذان';
    };
  });

  enableNotifBtn.addEventListener('click', async () => {
    if (!('Notification' in window)) {
      toast('المتصفح لا يدعم الإشعارات');
      return;
    }
    const perm = await Notification.requestPermission();
    updateNotifStatusUI();
    if (perm === 'granted') {
      new Notification('كن مع اللَّه', { body: 'تم تفعيل تنبيهات الصلاة بنجاح 🕌' });
      toast('تم تفعيل الإشعارات بنجاح 🔔');
    } else {
      toast('يرجى السماح بالإشعارات من إعدادات المتصفح');
    }
  });

  // بوصلة القبلة الرياضية + الحية
  function computeQiblaAngle(lat, lng) {
    const phiK = (21.4225 * Math.PI) / 180;
    const lambdaK = (39.8262 * Math.PI) / 180;
    const phi = (lat * Math.PI) / 180;
    const lambda = (lng * Math.PI) / 180;
    const num = Math.sin(lambdaK - lambda);
    const den = Math.cos(phi) * Math.tan(phiK) - Math.sin(phi) * Math.cos(lambdaK - lambda);
    let deg = (Math.atan2(num, den) * 180) / Math.PI;
    return (deg + 360) % 360;
  }

  function computeDistanceToMakkah(lat, lng) {
    const R = 6371;
    const dLat = ((21.4225 - lat) * Math.PI) / 180;
    const dLng = ((39.8262 - lng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat * Math.PI) / 180) * Math.cos((21.4225 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  let currentQiblaBearing = 0;

  function updateQiblaStatic() {
    currentQiblaBearing = computeQiblaAngle(state.lat, state.lng);
    const dist = computeDistanceToMakkah(state.lat, state.lng);
    qiblaAnglePill.textContent = `الزاوية: ${currentQiblaBearing.toFixed(1)}°`;
    qiblaDistPill.textContent = `المسافة لمكة: ${dist.toLocaleString('ar-EG')} كم`;
    if (!compassActive) {
      qiblaNeedleGroup.style.transform = `rotate(${currentQiblaBearing}deg)`;
    }
  }

  function handleOrientation(event) {
    const heading = event.webkitCompassHeading ?? (event.alpha != null ? 360 - event.alpha : null);
    if (heading == null) return;
    const relativeAngle = (currentQiblaBearing - heading + 360) % 360;
    qiblaNeedleGroup.style.transform = `rotate(${relativeAngle}deg)`;
  }

  liveCompassBtn.addEventListener('click', async () => {
    if (compassActive) {
      window.removeEventListener('deviceorientation', handleOrientation);
      compassActive = false;
      liveCompassBtn.textContent = '🧭 تفعيل البوصلة الحية (للموبايل)';
      qiblaNote.textContent = 'يشير السهم الذهبي نحو الكعبة المشرفة نسبةً إلى الشمال الجغرافي.';
      updateQiblaStatic();
      return;
    }

    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      try {
        const res = await DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') {
          toast('لم يتم منح إذن حساس البوصلة');
          return;
        }
      } catch {
        toast('تعذّر تفعيل حساس البوصلة');
        return;
      }
    }

    if ('DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', handleOrientation);
      compassActive = true;
      liveCompassBtn.textContent = '⏹️ إيقاف البوصلة الحية';
      qiblaNote.textContent = 'أمسك الهاتف أفقياً؛ سيتجه سهم الكعبة تلقائياً نحو القبلة.';
      toast('تم تفعيل البوصلة الحية 🧭');
    } else {
      toast('جهازك لا يحتوي على حساس بوصلة — يتم عرض الاتجاه الجغرافي');
    }
  });

  // التهيئة الأولية
  syncControlsFromState();
  loadExpandedAdhanLibrary();
  updateNotifStatusUI();
  updateQiblaStatic();
  fetchTimingsByCity();

  if (countdownTimer) clearInterval(countdownTimer);
  countdownTimer = setInterval(updateCountdown, 1000);

  // واجهة عامة للتكامل مع app.js
  window.KonPrayerModule = {
    onShow: () => {
      updateCountdown();
      updateNotifStatusUI();
    }
  };
})();
