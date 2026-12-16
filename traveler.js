/* قسم المسافر: مساعد السفر الإسلامي العالمي الذكي — ملف مستقل (traveler.js) */
(function () {
  const container = document.getElementById('view-traveler');
  if (!container) return;

  const TRAVEL_MODE_KEY = 'kon_travel_mode_v1';
  const LOC_CACHE_KEY = 'kon_traveler_loc_v1';
  const BAG_KEY = 'kon_traveler_bag_v1';
  const TRIPS_KEY = 'kon_traveler_trips_v1';

  let state = {
    lat: 21.4225,
    lon: 39.8262,
    city: 'مكة المكرمة',
    countryCode: 'SA',
    timings: null,
    qiblaDeg: 0,
    nearestMosqueText: 'اضغط للبحث عن أقرب مسجد',
    travelMode: localStorage.getItem(TRAVEL_MODE_KEY) === '1'
  };

  try {
    const savedLoc = JSON.parse(localStorage.getItem(LOC_CACHE_KEY) || 'null');
    if (savedLoc && savedLoc.lat) state = { ...state, ...savedLoc };
  } catch {}

  const DEFAULT_BAG = [
    { id: 'passport', label: '🛂 جواز السفر / التأشيرة', checked: false },
    { id: 'tickets', label: '🎫 التذاكر وبطاقة الصعود', checked: false },
    { id: 'idcard', label: '🪪 الهوية الوطنية', checked: false },
    { id: 'charger', label: '🔌 الشاحن والباوربانك', checked: false },
    { id: 'mat', label: '🧎 سجادة صلاة محمولة', checked: false },
    { id: 'mushaf', label: '📖 المصحف الشريف', checked: false },
    { id: 'meds', label: '🎒 مستلزمات السفر والأدوية', checked: false }
  ];

  const TRAVEL_ADHKAR = [
    { cat: 'أذكار قبل السفر', text: 'أَسْتَوْدِعُ اللَّهَ دِينَكَ وَأَمَانَتَكَ وَخَوَاتِيمَ عَمَلِكَ (يُقال للمسافر)، وأَسْتَوْدِعُكُمُ اللَّهَ الَّذِي لَا تَضِيعُ وَدَائِعُهُ.', count: 1 },
    { cat: 'دعاء الركوب', text: 'بِسْمِ اللَّهِ، الْحَمْدُ لِلَّهِ، ﴿ سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ ۝ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ ﴾.', count: 1 },
    { cat: 'دعاء السفر', text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَذَا وَاطْوِ عَنَّا بُعْدَهُ، اللَّهُمَّ أَنْتَ الصَّاحِبُ فِي السَّفَرِ وَالْخَلِيفَةُ فِي الْأَهْلِ.', count: 1 },
    { cat: 'دعاء دخول المدينة', text: 'اللَّهُمَّ رَبَّ السَّمَوَاتِ السَّبْعِ وَمَا أَظْلَلْنَ، وَرَبَّ الْأَرَضِينَ السَّبْعِ وَمَا أَقْلَلْنَ، أَسْأَلُكَ خَيْرَ هَذِهِ الْقَرْيَةِ وَخَيْرَ أَهْلِهَا، وَأَعُوذُ بِكَ مِنْ شَرِّهَا وَشَرِّ أَهْلِهَا.', count: 1 },
    { cat: 'أذكار الرجوع', text: 'آيِبُونَ تَائِبُونَ عَابِدُونَ لِرَبِّنَا حَامِدُونَ.', count: 3 }
  ];

  function toast(msg) {
    if (window.KonApp && typeof window.KonApp.showToast === 'function') {
      window.KonApp.showToast(msg);
    }
  }

  function calcQibla(lat, lon) {
    const kaabaLat = (21.4225 * Math.PI) / 180;
    const kaabaLon = (39.8262 * Math.PI) / 180;
    const uLat = (lat * Math.PI) / 180;
    const dLon = kaabaLon - (lon * Math.PI) / 180;
    const y = Math.sin(dLon);
    const x = Math.cos(uLat) * Math.tan(kaabaLat) - Math.sin(uLat) * Math.cos(dLon);
    let deg = (Math.atan2(y, x) * 180) / Math.PI;
    return Math.round((deg + 360) % 360);
  }

  function haversineKm(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  container.innerHTML = `
    <div class="traveler-hero">
      <div>
        <span class="traveler-hero-kicker">🌍 عالمي • يعمل في كل دول العالم</span>
        <h2>✈️ رفيقك في السفر — أينما كنت، عبادتك معك</h2>
        <p>مساعد سفر إسلامي ذكي: مواقيت الصلاة، الطائرة، القصر والجمع، المساجد، الحلال، القبلة، الحقيبة، وسجل رحلاتك.</p>
      </div>
      <div class="traveler-hero-actions">
        <button type="button" id="travelModeToggleBtn" class="travel-mode-btn ${state.travelMode ? 'active' : ''}">
          ${state.travelMode ? '✈️ وضع السفر: مفعّل ✓' : '✈️ تفعيل وضع السفر'}
        </button>
        <button type="button" class="back-home-btn" id="travelerBackHomeBtn">🏠 الرئيسية</button>
      </div>
    </div>

    <!-- تحديد الموقع (تلقائي أو بحث يدوي عن أي مدينة في العالم) -->
    <div class="traveler-loc-bar">
      <div class="traveler-loc-search">
        <input id="trvCityInput" type="text" class="trv-input" placeholder="ابحث عن أي مدينة في العالم (مثال: London, Tokyo, Istanbul, Cairo)..." />
        <button type="button" id="trvCitySearchBtn" class="trv-btn trv-btn-primary">🔍 بحث</button>
      </div>
      <button type="button" id="trvGpsBtn" class="trv-btn">📍 تحديد موقعي تلقائياً</button>
      <span id="trvCurrentLocBadge" style="font-size:0.84rem; color:var(--accent); font-weight:700;">📍 ${state.city}</span>
    </div>

    <!-- لوحة المسافر الذكية -->
    <div class="traveler-smart-board">
      <div class="trv-dash-tile">
        <span class="trv-dash-lbl">🕌 الصلاة القادمة</span>
        <span class="trv-dash-val" id="dashNextPrayer">--</span>
        <span class="trv-dash-sub" id="dashCountdown">00:00:00</span>
      </div>
      <div class="trv-dash-tile">
        <span class="trv-dash-lbl">🧭 اتجاه القبلة</span>
        <span class="trv-dash-val" id="dashQiblaDeg">--°</span>
        <span class="trv-dash-sub" id="dashKaabaDist">-- كم عن مكة</span>
      </div>
      <div class="trv-dash-tile">
        <span class="trv-dash-lbl">⚖️ حالة الصلاة</span>
        <span class="trv-dash-val" id="dashTravelStatus">${state.travelMode ? 'مسافر (قصر وجمع)' : 'مقيم'}</span>
        <span class="trv-dash-sub">حسب وضع السفر</span>
      </div>
      <div class="trv-dash-tile">
        <span class="trv-dash-lbl">📍 أقرب مسجد</span>
        <span class="trv-dash-val" id="dashNearestMosque" style="font-size:0.9rem;">اضغط «المساجد»</span>
        <span class="trv-dash-sub" id="dashTripStatus">رحلتك جاهزة</span>
      </div>
    </div>

    <!-- تبويبات خدمات السفر -->
    <div class="traveler-tabs" role="tablist">
      <button type="button" class="traveler-tab-btn active" data-tpanel="flight">🛫 صلاة الطائرة</button>
      <button type="button" class="traveler-tab-btn" data-tpanel="fiqh">⚖️ قصر وجمع الصلاة</button>
      <button type="button" class="traveler-tab-btn" data-tpanel="mosques">🕌 المساجد والمصليات</button>
      <button type="button" class="traveler-tab-btn" data-tpanel="halal">🍽️ المطاعم الحلال</button>
      <button type="button" class="traveler-tab-btn" data-tpanel="qibla">🧭 بوصلة القبلة</button>
      <button type="button" class="traveler-tab-btn" data-tpanel="bag">🎒 حقيبة المسافر</button>
      <button type="button" class="traveler-tab-btn" data-tpanel="adhkar">🤲 أذكار السفر</button>
      <button type="button" class="traveler-tab-btn" data-tpanel="trips">🗺️ سجل رحلاتي</button>
    </div>

    <!-- 1. صلاة الطائرة -->
    <section class="traveler-panel" id="tpanel-flight">
      <h3 style="margin-top:0;">🛫 مواقيت الصلاة في الطائرة (تقديرية حسب المسار)</h3>
      <div class="trv-grid">
        <div class="trv-field">
          <label for="fltDepInput">مدينة/مطار الإقلاع</label>
          <input id="fltDepInput" type="text" class="trv-input" value="Jeddah" />
        </div>
        <div class="trv-field">
          <label for="fltArrInput">مدينة/مطار الوصول</label>
          <input id="fltArrInput" type="text" class="trv-input" value="London" />
        </div>
        <div class="trv-field">
          <label for="fltDurInput">مدة الرحلة (بالساعات)</label>
          <input id="fltDurInput" type="number" min="1" max="20" value="6" class="trv-input" />
        </div>
        <div class="trv-field">
          <label>الحساب التقديري</label>
          <button type="button" id="calcFlightBtn" class="trv-btn trv-btn-primary">🧮 احسب مواقيت الرحلة</button>
        </div>
      </div>
      <div id="flightResultBox" class="trv-result-box" hidden></div>
    </section>

    <!-- 2. حاسبة قصر وجمع الصلاة -->
    <section class="traveler-panel" id="tpanel-fiqh" hidden>
      <h3 style="margin-top:0;">⚖️ حاسبة قصر وجمع الصلاة</h3>
      <div class="trv-grid">
        <div class="trv-field">
          <label for="fiqhDistInput">مسافة السفر (كم)</label>
          <input id="fiqhDistInput" type="number" min="0" value="120" class="trv-input" />
        </div>
        <div class="trv-field">
          <label for="fiqhDaysInput">مدة الإقامة في الوجهة (أيام)</label>
          <input id="fiqhDaysInput" type="number" min="0" value="3" class="trv-input" />
        </div>
        <div class="trv-field">
          <label for="fiqhMadhhabSelect">المرجعية الفقهية</label>
          <select id="fiqhMadhhabSelect" class="trv-select">
            <option value="jumhur">الجمهور (الشافعية/الحنابلة/المالكية: ~80 كم وأقل من 4 أيام)</option>
            <option value="hanafi">الحنفية (~77 كم وأقل من 15 يوماً)</option>
          </select>
        </div>
        <div class="trv-field">
          <label>عرض الحكم</label>
          <button type="button" id="calcFiqhBtn" class="trv-btn trv-btn-primary">📖 اعرض الأحكام</button>
        </div>
      </div>
      <div id="fiqhResultBox" class="trv-result-box"></div>
    </section>

    <!-- 3. دليل المساجد والمصليات -->
    <section class="traveler-panel" id="tpanel-mosques" hidden>
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem;">
        <h3 style="margin:0;">🕌 أقرب المساجد ومصليات المطارات</h3>
        <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
          <button type="button" id="findMosquesBtn" class="trv-btn trv-btn-primary">🔍 ابحث عن المساجد القريبة</button>
          <button type="button" id="catchPrayerBtn" class="trv-btn">⏱️ هل تلحق الصلاة؟</button>
        </div>
      </div>
      <div id="catchPrayerResult" class="trv-result-box" hidden></div>
      <div id="mosquesList" class="trv-places-list"></div>
    </section>

    <!-- 4. دليل المطاعم الحلال -->
    <section class="traveler-panel" id="tpanel-halal" hidden>
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.6rem;">
        <div>
          <h3 style="margin:0;">🍽️ دليل المطاعم الحلال القريبة</h3>
          <p style="margin:0.2rem 0 0; font-size:0.82rem; color:var(--text-muted);">نوضح مصدر التأكيد لكل مطعم، ولا يُعد غياب المعلومة دليلاً على أن الطعام حلال.</p>
        </div>
        <button type="button" id="findHalalBtn" class="trv-btn trv-btn-primary">🔍 بحث عن مطاعم حلال</button>
      </div>
      <div id="halalList" class="trv-places-list"></div>
    </section>

    <!-- 5. بوصلة القبلة الذكية -->
    <section class="traveler-panel" id="tpanel-qibla" hidden>
      <h3 style="margin-top:0;">🧭 بوصلة القبلة الذكية</h3>
      <div class="trv-compass-wrap">
        <svg class="trv-compass-svg" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="90" fill="none" stroke="var(--border)" stroke-width="4" />
          <text x="100" y="25" text-anchor="middle" fill="var(--text-muted)" font-size="14" font-weight="700">ش N</text>
          <g id="trvCompassNeedle" transform="rotate(0 100 100)">
            <polygon points="100,26 110,100 90,100" fill="var(--accent)" />
            <polygon points="100,174 108,100 92,100" fill="rgba(148,163,184,0.45)" />
          </g>
          <circle cx="100" cy="100" r="8" fill="var(--accent)" />
        </svg>
        <div id="trvQiblaDetails" style="font-weight:700;">زاوية القبلة: --°</div>
        <button type="button" id="enableLiveCompassBtn" class="trv-btn trv-btn-primary">📱 تفعيل البوصلة الحية (معايرة بحركة ∞)</button>
      </div>
    </section>

    <!-- 6. حقيبة المسافر -->
    <section class="traveler-panel" id="tpanel-bag" hidden>
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
        <h3 style="margin:0;">🎒 حقيبة المسافر</h3>
        <span id="bagProgressBadge" style="color:var(--accent); font-weight:800;">0% جاهز</span>
      </div>
      <div id="trvBagList" class="trv-bag-list"></div>
      <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
        <input id="newBagItemInput" type="text" class="trv-input" placeholder="أضف غرضاً جديداً..." style="max-width:250px;" />
        <button type="button" id="addBagItemBtn" class="trv-btn trv-btn-primary">+ إضافة</button>
      </div>
    </section>

    <!-- 7. أذكار السفر التفاعلية -->
    <section class="traveler-panel" id="tpanel-adhkar" hidden>
      <h3 style="margin-top:0;">🤲 أذكار السفر التفاعلية</h3>
      <div id="trvAdhkarList"></div>
    </section>

    <!-- 8. سجل رحلاتي -->
    <section class="traveler-panel" id="tpanel-trips" hidden>
      <h3 style="margin-top:0;">🗺️ سجل رحلاتي (يعمل بدون إنترنت)</h3>
      <div class="trv-grid" style="margin-bottom:0.8rem;">
        <div class="trv-field">
          <label for="tripDestInput">الوجهة</label>
          <input id="tripDestInput" type="text" class="trv-input" placeholder="مثال: المدينة المنورة / إسطنبول" />
        </div>
        <div class="trv-field">
          <label for="tripDateInput">تاريخ الرحلة</label>
          <input id="tripDateInput" type="date" class="trv-input" />
        </div>
        <div class="trv-field">
          <label for="tripNoteInput">ملاحظاتك</label>
          <input id="tripNoteInput" type="text" class="trv-input" placeholder="اسم الفندق أو المسجد القريب..." />
        </div>
        <div class="trv-field">
          <label>حفظ الرحلة</label>
          <button type="button" id="saveTripBtn" class="trv-btn trv-btn-primary">💾 حفظ في سجلي</button>
        </div>
      </div>
      <div id="tripsListContainer"></div>
    </section>
  `;

  document.getElementById('travelerBackHomeBtn').addEventListener('click', () => {
    if (window.KonApp && window.KonApp.switchView) window.KonApp.switchView('home');
  });

  // وضع السفر
  document.getElementById('travelModeToggleBtn').addEventListener('click', (e) => {
    state.travelMode = !state.travelMode;
    localStorage.setItem(TRAVEL_MODE_KEY, state.travelMode ? '1' : '0');
    e.currentTarget.classList.toggle('active', state.travelMode);
    e.currentTarget.textContent = state.travelMode ? '✈️ وضع السفر: مفعّل ✓' : '✈️ تفعيل وضع السفر';
    document.getElementById('dashTravelStatus').textContent = state.travelMode ? 'مسافر (قصر وجمع)' : 'مقيم';
    toast(state.travelMode ? 'تم تفعيل وضع السفر ✈️' : 'تم إيقاف وضع السفر');
  });

  // التبويبات
  container.querySelectorAll('.traveler-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.traveler-tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const target = btn.dataset.tpanel;
      container.querySelectorAll('.traveler-panel').forEach((p) => {
        p.hidden = p.id !== `tpanel-${target}`;
      });
      const locKeyNow = `${state.lat.toFixed(3)},${state.lon.toFixed(3)}`;
      if (target === 'mosques' && document.getElementById('mosquesList').dataset.locKey !== locKeyNow) {
        searchMosques();
      } else if (target === 'halal' && document.getElementById('halalList').dataset.locKey !== locKeyNow) {
        searchHalal();
      }
    });
  });

  // تحديث المواقيت والقبلة
  async function refreshPrayerAndQibla() {
    state.qiblaDeg = calcQibla(state.lat, state.lon);
    const dist = Math.round(haversineKm(state.lat, state.lon, 21.4225, 39.8262));
    document.getElementById('dashQiblaDeg').textContent = `${state.qiblaDeg}°`;
    document.getElementById('dashKaabaDist').textContent = `${dist.toLocaleString('ar-EG')} كم عن مكة`;
    document.getElementById('trvQiblaDetails').textContent = `اتجاه القبلة: ${state.qiblaDeg}° من الشمال • المسافة: ${dist} كم`;
    document.getElementById('trvCompassNeedle').setAttribute('transform', `rotate(${state.qiblaDeg} 100 100)`);
    document.getElementById('trvCurrentLocBadge').textContent = `📍 ${state.city}`;
    localStorage.setItem(LOC_CACHE_KEY, JSON.stringify({ lat: state.lat, lon: state.lon, city: state.city, countryCode: state.countryCode, timings: state.timings }));

    try {
      const res = await fetch(`https://api.aladhan.com/v1/timings?latitude=${state.lat}&longitude=${state.lon}&method=3`);
      const json = await res.json();
      if (json.code === 200 && json.data) {
        state.timings = json.data.timings;
        localStorage.setItem(LOC_CACHE_KEY, JSON.stringify({ lat: state.lat, lon: state.lon, city: state.city, countryCode: state.countryCode, timings: state.timings }));
        updateNextPrayerUI();
      }
    } catch {
      updateNextPrayerUI();
    }
  }

  function updateNextPrayerUI() {
    if (!state.timings) return;
    const names = [
      ['Fajr', 'الفجر'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']
    ];
    const now = new Date();
    const nowMins = now.getHours() * 60 + now.getMinutes();
    let next = null;
    for (const [k, ar] of names) {
      const [hh, mm] = (state.timings[k] || '00:00').split(':').map(Number);
      const m = hh * 60 + mm;
      if (m > nowMins) {
        next = { name: ar, diffMins: m - nowMins, time: state.timings[k] };
        break;
      }
    }
    if (!next) {
      const [hh, mm] = (state.timings.Fajr || '05:00').split(':').map(Number);
      next = { name: 'الفجر', diffMins: (24 * 60 - nowMins) + (hh * 60 + mm), time: state.timings.Fajr };
    }
    const h = Math.floor(next.diffMins / 60);
    const m = next.diffMins % 60;
    document.getElementById('dashNextPrayer').textContent = `${next.name} (${next.time})`;
    document.getElementById('dashCountdown').textContent = `متبقي ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
  }

  // البحث اليدوي عن أي مدينة في العالم
  document.getElementById('trvCitySearchBtn').addEventListener('click', async () => {
    const q = document.getElementById('trvCityInput').value.trim();
    if (!q) return;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&q=${encodeURIComponent(q)}`);
      const arr = await res.json();
      if (arr && arr[0]) {
        state.lat = parseFloat(arr[0].lat);
        state.lon = parseFloat(arr[0].lon);
        state.city = arr[0].display_name.split(',')[0];
        if (arr[0].address && arr[0].address.country_code) state.countryCode = arr[0].address.country_code.toUpperCase();
        toast(`تم تحديد الموقع: ${state.city} 🌍`);
        refreshPrayerAndQibla();
      } else {
        toast('لم يتم العثور على المدينة، جرّب كتابة الاسم بالإنجليزية');
      }
    } catch {
      toast('تعذر البحث عن المدينة حالياً');
    }
  });

  document.getElementById('trvGpsBtn').addEventListener('click', () => {
    if (!navigator.geolocation) return toast('المتصفح لا يدعم تحديد الموقع');
    navigator.geolocation.getCurrentPosition(async (pos) => {
      state.lat = pos.coords.latitude;
      state.lon = pos.coords.longitude;
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${state.lat}&lon=${state.lon}`);
        const json = await res.json();
        state.city = (json.address && (json.address.city || json.address.town || json.address.country)) || 'موقعي الحالي';
      } catch {
        state.city = 'موقعي الحالي';
      }
      refreshPrayerAndQibla();
      toast('تم تحديث موقعك بنجاح 📍');
    }, () => toast('تعذر الوصول للموقع، يمكنك البحث باسم المدينة يدوياً'));
  });

  // 1. صلاة الطائرة
  document.getElementById('calcFlightBtn').addEventListener('click', async () => {
    const dep = document.getElementById('fltDepInput').value.trim() || 'Jeddah';
    const arr = document.getElementById('fltArrInput').value.trim() || 'London';
    const dur = Number(document.getElementById('fltDurInput').value) || 6;
    const box = document.getElementById('flightResultBox');
    box.hidden = false;
    box.textContent = 'جاري حساب مواقيت المسار التقديرية...';
    try {
      const [r1, r2] = await Promise.all([
        fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(dep)}`).then((r) => r.json()),
        fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(arr)}`).then((r) => r.json())
      ]);
      const lat1 = r1[0] ? parseFloat(r1[0].lat) : state.lat;
      const lon1 = r1[0] ? parseFloat(r1[0].lon) : state.lon;
      const lat2 = r2[0] ? parseFloat(r2[0].lat) : state.lat;
      const lon2 = r2[0] ? parseFloat(r2[0].lon) : state.lon;
      const midLat = (lat1 + lat2) / 2;
      const midLon = (lon1 + lon2) / 2;
      const tRes = await fetch(`https://api.aladhan.com/v1/timings?latitude=${midLat}&longitude=${midLon}&method=3`).then((r) => r.json());
      const t = tRes.data.timings;
      box.innerHTML = `
        <strong>✈️ مسار الرحلة: ${dep} ➔ ${arr} (${dur} ساعات)</strong><br>
        مواقيت منتصف المسار التقديرية: الفجر <b>${t.Fajr}</b> • الظهر <b>${t.Dhuhr}</b> • العصر <b>${t.Asr}</b> • المغرب <b>${t.Maghrib}</b> • العشاء <b>${t.Isha}</b>.<br>
        <small style="color:var(--text-muted);">⚠️ تنبيه: الحساب تقديري لاختلاف المناطق الزمنية وسرعة الطائرة؛ صلِّ عند دخول الوقت حسب رؤية الأفق أو شاشة الطائرة.</small>
      `;
    } catch {
      box.textContent = 'تعذر الحساب، يرجى التحقق من أسماء المدن أو الاتصال.';
    }
  });

  // 2. حاسبة قصر وجمع الصلاة
  function calcFiqh() {
    const dist = Number(document.getElementById('fiqhDistInput').value) || 0;
    const days = Number(document.getElementById('fiqhDaysInput').value) || 0;
    const madhhab = document.getElementById('fiqhMadhhabSelect').value;
    const minDist = madhhab === 'hanafi' ? 77 : 80;
    const maxDays = madhhab === 'hanafi' ? 14 : 4;

    const box = document.getElementById('fiqhResultBox');
    if (dist < minDist) {
      box.innerHTML = `❌ <strong>لا يشرع القصر والجمع</strong> لأن المسافة (${dist} كم) أقل من مسافة القصر المعتمدة (~${minDist} كم). تصلى الصلوات تامة.`;
    } else if (days > maxDays) {
      box.innerHTML = `⚠️ <strong>حكم المقيم</strong>: إذا نويت الإقامة أكثر من ${maxDays} أيام في وجهتك فعند ${madhhab === 'hanafi' ? 'الحنفية' : 'الجمهور'} تتم الصلاة ولا تقصر بعد الوصول، أما في الطريق فتقصر وتجمع.`;
    } else {
      box.innerHTML = `
        ✅ <strong>يرخص لك القصر والجمع</strong> (المسافة ${dist} كم والإقامة ${days} أيام):<br>
        • <b>القصر</b>: الظهر ركعتان، العصر ركعتان، العشاء ركعتان. (الفجر ركعتان والمغرب 3 ركعات لا يُقصران).<br>
        • <b>الجمع</b>: يجوز جمع الظهر مع العصر (تقديماً أو تأخيراً)، والمغرب مع العشاء.<br>
        <small style="color:var(--text-muted);">ملاحظة: في المسائل الخاصة يُنصح بسؤال أهل العلم.</small>
      `;
    }
  }
  document.getElementById('calcFiqhBtn').addEventListener('click', calcFiqh);
  calcFiqh();

  // مساعد استعلام الخرائط عبر عدة خوادم Overpass مع مهلة زمنية + بديل Nominatim
  async function fetchOverpass(query) {
    const mirrors = [
      'https://overpass-api.de/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter',
      'https://maps.mail.ru/osm/tools/overpass/api/interpreter'
    ];
    for (const url of mirrors) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 9000);
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
          body: 'data=' + encodeURIComponent(query),
          signal: ctrl.signal
        });
        clearTimeout(timer);
        if (!res.ok) continue;
        const json = await res.json();
        if (json && Array.isArray(json.elements)) return json.elements;
      } catch {
        clearTimeout(timer);
      }
    }
    return null;
  }

  async function fetchNominatimNearby(keywords) {
    const d = 0.08; // ~8-9 كم حول الموقع
    const viewbox = `${state.lon - d},${state.lat + d},${state.lon + d},${state.lat - d}`;
    const results = [];
    for (const kw of keywords) {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&limit=10&bounded=1&viewbox=${viewbox}&q=${encodeURIComponent(kw)}`;
        const res = await fetch(url);
        if (!res.ok) continue;
        const arr = await res.json();
        if (Array.isArray(arr)) results.push(...arr);
      } catch {}
    }
    return results;
  }

  // 3. المساجد القريبة + تلحق الصلاة
  async function searchMosques() {
    const listEl = document.getElementById('mosquesList');
    listEl.dataset.locKey = `${state.lat.toFixed(3)},${state.lon.toFixed(3)}`;
    listEl.innerHTML = `<p style="color:var(--text-muted);">جاري البحث عن أقرب المساجد ومصليات المطار حول <strong>${state.city}</strong>...</p>`;

    const q = `[out:json][timeout:12];(
      node["amenity"="place_of_worship"]["religion"="muslim"](around:7000,${state.lat},${state.lon});
      way["amenity"="place_of_worship"]["religion"="muslim"](around:7000,${state.lat},${state.lon});
      node["building"="mosque"](around:7000,${state.lat},${state.lon});
      way["building"="mosque"](around:7000,${state.lat},${state.lon});
      node["amenity"="place_of_worship"]["name"~"مسجد|جامع|مصلى|mosque|masjid|musalla|prayer",i](around:7000,${state.lat},${state.lon});
      way["amenity"="place_of_worship"]["name"~"مسجد|جامع|مصلى|mosque|masjid|musalla|prayer",i](around:7000,${state.lat},${state.lon});
    );out center 18;`;

    let elems = [];
    const raw = await fetchOverpass(q);
    if (raw && raw.length) {
      const seen = new Set();
      elems = raw.map((e) => {
        const lat = e.lat || (e.center && e.center.lat);
        const lon = e.lon || (e.center && e.center.lon);
        const name = (e.tags && (e.tags['name:ar'] || e.tags.name || e.tags['name:en'])) || 'مسجد / مصلى';
        const km = lat ? haversineKm(state.lat, state.lon, lat, lon) : 99;
        return { name, lat, lon, km };
      }).filter((m) => {
        if (!m.lat) return false;
        const k = `${m.name}_${m.lat.toFixed(4)}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      }).sort((a, b) => a.km - b.km);
    }

    // بديل تلقائي عبر Nominatim إذا لم يرجع Overpass نتائج
    if (!elems.length) {
      const nom = await fetchNominatimNearby(['mosque', 'مسجد']);
      const seen = new Set();
      elems = nom.map((n) => {
        const lat = parseFloat(n.lat);
        const lon = parseFloat(n.lon);
        const name = (n.display_name || 'مسجد').split(',')[0];
        return { name, lat, lon, km: haversineKm(state.lat, state.lon, lat, lon) };
      }).filter((m) => {
        const k = `${m.name}_${m.lat.toFixed(4)}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      }).sort((a, b) => a.km - b.km);
    }

    const gmapsAll = `https://www.google.com/maps/search/mosque+OR+مسجد/@${state.lat},${state.lon},14z`;
    const gmapsHeader = `<div style="grid-column:1/-1; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.25rem;">
      <span style="font-size:0.84rem; color:var(--text-muted);">النتائج حول: <strong>${state.city}</strong></span>
      <a href="${gmapsAll}" target="_blank" rel="noopener" class="trv-btn" style="text-decoration:none;">🗺️ عرض كل المساجد على خرائط جوجل</a>
    </div>`;

    if (!elems.length) {
      listEl.innerHTML = gmapsHeader + '<p style="color:var(--text-muted);">لم يتم العثور على مساجد مسجلة في خرائط OpenStreetMap لهذا النطاق، يمكنك فتح خرائط جوجل مباشرة من الزر أعلاه.</p>';
      return;
    }
    document.getElementById('dashNearestMosque').textContent = `${elems[0].name} (${elems[0].km.toFixed(1)} كم)`;
    listEl.innerHTML = gmapsHeader + elems.slice(0, 10).map((m) => `
      <div class="trv-place-card">
        <strong>🕌 ${m.name}</strong>
        <span style="font-size:0.82rem; color:var(--text-muted);">المسافة: ${m.km.toFixed(2)} كم (~${Math.max(1, Math.round(m.km * 12))} دقيقة مشياً)</span>
        <a href="https://www.google.com/maps/dir/?api=1&destination=${m.lat},${m.lon}" target="_blank" rel="noopener" class="trv-btn" style="text-align:center; text-decoration:none;">🗺️ فتح الاتجاهات</a>
      </div>
    `).join('');
  }
  document.getElementById('findMosquesBtn').addEventListener('click', searchMosques);

  document.getElementById('catchPrayerBtn').addEventListener('click', () => {
    const box = document.getElementById('catchPrayerResult');
    box.hidden = false;
    const nxt = document.getElementById('dashNextPrayer').textContent;
    const cnt = document.getElementById('dashCountdown').textContent;
    box.innerHTML = `🕌 <strong>الصلاة القادمة: ${nxt}</strong> (${cnt}).<br>إذا كان المسجد يبعد أقل من 1 كم (حوالي 10–12 دقيقة مشياً) فتدرك الجماعة بإذن الله!`;
  });

  // 4. المطاعم الحلال العالمية
  const MUSLIM_COUNTRIES = new Set(['SA','AE','EG','KW','QA','BH','OM','JO','MA','TN','DZ','IQ','LB','SY','YE','SD','LY','TR','MY','ID','PK','BD']);

  async function searchHalal() {
    const listEl = document.getElementById('halalList');
    listEl.dataset.locKey = `${state.lat.toFixed(3)},${state.lon.toFixed(3)}`;
    listEl.innerHTML = `<p style="color:var(--text-muted);">جاري البحث عن المطاعم الحلال القريبة حول <strong>${state.city}</strong>...</p>`;

    const qHalal = `[out:json][timeout:12];(
      node["amenity"="restaurant"]["diet:halal"="yes"](around:7000,${state.lat},${state.lon});
      way["amenity"="restaurant"]["diet:halal"="yes"](around:7000,${state.lat},${state.lon});
      node["amenity"="restaurant"]["cuisine"~"halal|middle_eastern|arabic|turkish|pakistani|indian|lebanese|syrian|egyptian|saudi|kebab",i](around:7000,${state.lat},${state.lon});
      way["amenity"="restaurant"]["cuisine"~"halal|middle_eastern|arabic|turkish|pakistani|indian|lebanese|syrian|egyptian|saudi|kebab",i](around:7000,${state.lat},${state.lon});
    );out center 18;`;

    let raw = await fetchOverpass(qHalal);
    // في الدول الإسلامية غالباً لا تُوسم المطاعم بـ diet:halal، فنبحث عن المطاعم القريبة مع توضيح الحالة
    if ((!raw || !raw.length) && MUSLIM_COUNTRIES.has((state.countryCode || '').toUpperCase())) {
      const qLocal = `[out:json][timeout:12];(
        node["amenity"="restaurant"](around:5000,${state.lat},${state.lon});
        way["amenity"="restaurant"](around:5000,${state.lat},${state.lon});
      );out center 15;`;
      raw = await fetchOverpass(qLocal);
    }

    let elems = [];
    if (raw && raw.length) {
      const seen = new Set();
      elems = raw.map((e) => {
        const lat = e.lat || (e.center && e.center.lat);
        const lon = e.lon || (e.center && e.center.lon);
        const tags = e.tags || {};
        const isConfirmed = tags['diet:halal'] === 'yes';
        const isMuslimCountry = MUSLIM_COUNTRIES.has((state.countryCode || '').toUpperCase());
        const name = tags['name:ar'] || tags.name || tags['name:en'] || 'مطعم';
        const km = lat ? haversineKm(state.lat, state.lon, lat, lon) : 99;
        return { name, isConfirmed, isMuslimCountry, cuisine: tags.cuisine || 'متنوع', lat, lon, km };
      }).filter((r) => {
        if (!r.lat) return false;
        const k = `${r.name}_${r.lat.toFixed(4)}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      }).sort((a, b) => a.km - b.km);
    }

    // بديل Nominatim عند تعذر Overpass أو قلة النتائج
    if (!elems.length) {
      const nom = await fetchNominatimNearby(['halal restaurant', 'مطعم']);
      const seen = new Set();
      const isMuslimCountry = MUSLIM_COUNTRIES.has((state.countryCode || '').toUpperCase());
      elems = nom.map((n) => {
        const lat = parseFloat(n.lat);
        const lon = parseFloat(n.lon);
        const name = (n.display_name || 'مطعم').split(',')[0];
        return { name, isConfirmed: false, isMuslimCountry, cuisine: 'مطعم', lat, lon, km: haversineKm(state.lat, state.lon, lat, lon) };
      }).filter((r) => {
        const k = `${r.name}_${r.lat.toFixed(4)}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      }).sort((a, b) => a.km - b.km);
    }

    const gmapsAll = `https://www.google.com/maps/search/halal+restaurant/@${state.lat},${state.lon},14z`;
    const gmapsHeader = `<div style="grid-column:1/-1; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.25rem;">
      <span style="font-size:0.84rem; color:var(--text-muted);">النتائج حول: <strong>${state.city}</strong></span>
      <a href="${gmapsAll}" target="_blank" rel="noopener" class="trv-btn" style="text-decoration:none;">🗺️ بحث مطاعم حلال في خرائط جوجل</a>
    </div>`;

    if (!elems.length) {
      listEl.innerHTML = gmapsHeader + '<p style="color:var(--text-muted);">لم يتم العثور على مطاعم موسومة كحلال في قاعدة OpenStreetMap لهذا النطاق، يمكنك البحث مباشرة عبر خرائط جوجل من الزر أعلاه.</p>';
      return;
    }
    listEl.innerHTML = gmapsHeader + elems.slice(0, 10).map((r) => {
      let badgeHtml = '';
      if (r.isConfirmed) {
        badgeHtml = `<span class="trv-badge-verified">✓ موثق كحلال في OpenStreetMap (diet:halal=yes)</span>`;
      } else if (r.isMuslimCountry) {
        badgeHtml = `<span class="trv-badge-verified">🕌 ضمن دولة إسلامية — يُرجى التحقق عند اللزوم</span>`;
      } else {
        badgeHtml = `<span class="trv-badge-warn">⚠️ لم يوثق كحلال رسمياً — تأكد من الشهادة قبل الطلب</span>`;
      }
      return `
        <div class="trv-place-card">
          <strong>🍽️ ${r.name}</strong>
          ${badgeHtml}
          <span style="font-size:0.82rem; color:var(--text-muted);">المسافة: ${r.km.toFixed(2)} كم • التصنيف: ${r.cuisine}</span>
          <a href="https://www.google.com/maps/dir/?api=1&destination=${r.lat},${r.lon}" target="_blank" rel="noopener" class="trv-btn" style="text-align:center; text-decoration:none;">🗺️ الاتجاهات</a>
        </div>
      `;
    }).join('');
  }
  document.getElementById('findHalalBtn').addEventListener('click', searchHalal);

  // 5. البوصلة الحية
  document.getElementById('enableLiveCompassBtn').addEventListener('click', () => {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then((res) => {
        if (res === 'granted') startCompassListener();
      }).catch(() => {});
    } else {
      startCompassListener();
    }
    toast('حرّك الهاتف بشكل رقم 8 لمعايرة البوصلة بدقة 🧭');
  });

  function startCompassListener() {
    window.addEventListener('deviceorientationabsolute', (e) => {
      if (e.alpha == null) return;
      const heading = 360 - e.alpha;
      const rot = (state.qiblaDeg - heading + 360) % 360;
      document.getElementById('trvCompassNeedle').setAttribute('transform', `rotate(${rot} 100 100)`);
    }, true);
  }

  // 6. حقيبة المسافر
  function loadBag() {
    try {
      const saved = JSON.parse(localStorage.getItem(BAG_KEY) || 'null');
      if (Array.isArray(saved) && saved.length) return saved;
    } catch {}
    return DEFAULT_BAG;
  }

  function renderBag() {
    const bag = loadBag();
    const listEl = document.getElementById('trvBagList');
    listEl.innerHTML = '';
    bag.forEach((item, idx) => {
      const row = document.createElement('label');
      row.className = 'trv-bag-item' + (item.checked ? ' checked' : '');
      row.innerHTML = `<input type="checkbox" ${item.checked ? 'checked' : ''} /> <span>${item.label}</span>`;
      row.querySelector('input').addEventListener('change', (e) => {
        bag[idx].checked = e.target.checked;
        localStorage.setItem(BAG_KEY, JSON.stringify(bag));
        renderBag();
      });
      listEl.appendChild(row);
    });
    const done = bag.filter((i) => i.checked).length;
    const pct = bag.length ? Math.round((done / bag.length) * 100) : 0;
    document.getElementById('bagProgressBadge').textContent = `${pct}% جاهز (${done}/${bag.length})`;
  }

  document.getElementById('addBagItemBtn').addEventListener('click', () => {
    const input = document.getElementById('newBagItemInput');
    const txt = input.value.trim();
    if (!txt) return;
    const bag = loadBag();
    bag.push({ id: `c_${Date.now()}`, label: txt, checked: false });
    localStorage.setItem(BAG_KEY, JSON.stringify(bag));
    input.value = '';
    renderBag();
  });

  // 7. أذكار السفر التفاعلية مع عداد وصوت
  function renderTravelAdhkar() {
    const box = document.getElementById('trvAdhkarList');
    box.innerHTML = '';
    TRAVEL_ADHKAR.forEach((d) => {
      let rem = d.count;
      const card = document.createElement('div');
      card.className = 'trv-dhikr-card';
      card.innerHTML = `
        <strong style="color:var(--accent); font-size:0.86rem;">${d.cat}</strong>
        <p class="trv-dhikr-text">${d.text}</p>
        <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
          <button type="button" class="trv-btn trv-btn-primary dhikr-cnt-btn">التكرار المتبقي: ${rem}</button>
          <button type="button" class="trv-btn dhikr-speak-btn">🔊 استماع</button>
          <button type="button" class="trv-btn dhikr-copy-btn">📋 نسخ</button>
        </div>
      `;
      card.querySelector('.dhikr-cnt-btn').addEventListener('click', (e) => {
        if (rem > 0) rem -= 1;
        e.currentTarget.textContent = rem === 0 ? '✓ تم الذكر' : `التكرار المتبقي: ${rem}`;
      });
      card.querySelector('.dhikr-speak-btn').addEventListener('click', () => {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(d.text);
          u.lang = 'ar-SA';
          u.rate = 0.88;
          window.speechSynthesis.speak(u);
        }
      });
      card.querySelector('.dhikr-copy-btn').addEventListener('click', () => {
        navigator.clipboard.writeText(d.text).then(() => toast('تم نسخ الذكر 📋')).catch(() => {});
      });
      box.appendChild(card);
    });
  }

  // 8. سجل رحلاتي
  function renderTrips() {
    let trips = [];
    try { trips = JSON.parse(localStorage.getItem(TRIPS_KEY) || '[]'); } catch {}
    const box = document.getElementById('tripsListContainer');
    if (!trips.length) {
      box.innerHTML = '<p style="color:var(--text-muted); font-size:0.86rem;">لم تسجل أي رحلات بعد.</p>';
      return;
    }
    document.getElementById('dashTripStatus').textContent = `رحلة: ${trips[0].dest}`;
    box.innerHTML = trips.map((t, idx) => `
      <div class="trv-dhikr-card" style="display:flex; justify-content:space-between; align-items:center; gap:0.6rem; flex-wrap:wrap;">
        <div>
          <strong>✈️ ${t.dest}</strong> <small style="color:var(--accent);">(${t.date || 'بدون تاريخ'})</small>
          <div style="font-size:0.84rem; color:var(--text-muted);">${t.note || ''}</div>
        </div>
        <button type="button" class="trv-btn" data-del-trip="${idx}">🗑️ حذف</button>
      </div>
    `).join('');
    box.querySelectorAll('[data-del-trip]').forEach((b) => {
      b.addEventListener('click', () => {
        trips.splice(Number(b.dataset.delTrip), 1);
        localStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
        renderTrips();
      });
    });
  }

  document.getElementById('saveTripBtn').addEventListener('click', () => {
    const dest = document.getElementById('tripDestInput').value.trim();
    if (!dest) return toast('اكتب وجهة الرحلة أولاً');
    const date = document.getElementById('tripDateInput').value;
    const note = document.getElementById('tripNoteInput').value.trim();
    let trips = [];
    try { trips = JSON.parse(localStorage.getItem(TRIPS_KEY) || '[]'); } catch {}
    trips.unshift({ dest, date, note });
    localStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
    document.getElementById('tripDestInput').value = '';
    document.getElementById('tripNoteInput').value = '';
    renderTrips();
    toast('تم حفظ الرحلة في سجلك 💾');
  });

  // التهيئة الأولية
  refreshPrayerAndQibla();
  renderBag();
  renderTravelAdhkar();
  renderTrips();
})();