/* ================================================================
   قسم صلاتي — مواقيت الصلاة • القبلة • الأذان • قيام الليل • الإعدادات
   • مواقيت حقيقية من Aladhan API v1 مع حفظ محلي للعمل دون إنترنت
   • بوصلة قبلة حقيقية بمستشعر الهاتف (DeviceOrientation) + حساب فلكي دقيق عند عدم توفر المستشعر
   • مكتبة أذان حقيقية (مضبوطة + 200+ صوت من Kiwifu/adhan-mp3) وتخصيص لكل صلاة
   • حساب شرعي دقيق لمنتصف الليل والثلث الأخير لقيام الليل
   • شريط تنقل سفلي خاص بالقسم (4 صفحات) + صفحة إعدادات مستقلة (⚙️)
   ================================================================ */
(function () {
  const container = document.getElementById('view-prayer');
  if (!container) return;

  const STATE_KEY = 'kon_salati_state_v2';
  const CACHE_KEY = 'kon_salati_timings_cache_v2';
  const ADHAN_CACHE_KEY = 'kon_adhan_library_v1';
  const ADHAN_FAV_KEY = 'kon_salati_adhan_favs_v1';

  const MAKKAH_LAT = 21.4225;
  const MAKKAH_LON = 39.8262;

  const PRAYERS_LIST = [
    { key: 'Fajr', name: 'الفجر', icon: '🌄' },
    { key: 'Sunrise', name: 'الشروق', icon: '☀️' },
    { key: 'Dhuhr', name: 'الظهر', icon: '🌞' },
    { key: 'Asr', name: 'العصر', icon: '🌤️' },
    { key: 'Maghrib', name: 'المغرب', icon: '🌅' },
    { key: 'Isha', name: 'العشاء', icon: '🌙' }
  ];

  const ADHAN_PRAYERS = PRAYERS_LIST.filter((p) => p.key !== 'Sunrise');

  const METHODS = [
    { id: 4, name: 'أم القرى — مكة المكرمة' },
    { id: 5, name: 'الهيئة المصرية العامة للمساحة' },
    { id: 3, name: 'رابطة العالم الإسلامي' },
    { id: 2, name: 'الجمعية الإسلامية لأمريكا الشمالية (ISNA)' },
    { id: 1, name: 'جامعة العلوم الإسلامية بكراتشي' },
    { id: 9, name: 'الكويت' },
    { id: 10, name: 'قطر' },
    { id: 16, name: 'الإمارات — دبي' }
  ];

  const PRESET_CITIES = [
    { label: 'جدة', city: 'Jeddah', country: 'Saudi Arabia', lat: 21.4858, lon: 39.1925 },
    { label: 'مكة المكرمة', city: 'Makkah', country: 'Saudi Arabia', lat: 21.3891, lon: 39.8579 },
    { label: 'المدينة المنورة', city: 'Madinah', country: 'Saudi Arabia', lat: 24.5247, lon: 39.5692 },
    { label: 'الرياض', city: 'Riyadh', country: 'Saudi Arabia', lat: 24.7136, lon: 46.6753 },
    { label: 'القاهرة', city: 'Cairo', country: 'Egypt', lat: 30.0444, lon: 31.2357 },
    { label: 'الإسكندرية', city: 'Alexandria', country: 'Egypt', lat: 31.2001, lon: 29.9187 },
    { label: 'دبي', city: 'Dubai', country: 'UAE', lat: 25.2048, lon: 55.2708 },
    { label: 'الكويت', city: 'Kuwait City', country: 'Kuwait', lat: 29.3759, lon: 47.9774 },
    { label: 'الدوحة', city: 'Doha', country: 'Qatar', lat: 25.2854, lon: 51.531 },
    { label: 'عمّان', city: 'Amman', country: 'Jordan', lat: 31.9454, lon: 35.9284 }
  ];

  const BASE_ADHAN_TRACKS = [
    {
      name: 'علي بن أحمد ملا — الحرم المكي',
      cat: 'haram',
      url: 'https://cdn.jsdelivr.net/gh/Kiwifu/adhan-mp3@main/' + encodeURIComponent('Ali_Ibn_Ahmad_Mala_1_-_Al_Haram_Al_Maki_(علي_بن_أحمد_ملا_-_الحرم_المكي).mp3')
    },
    { name: 'أذان الدوحة — الفجر (قطر)', cat: 'qatar', url: 'https://archive.org/download/adhan.recordings.from.doha.qatar/Adhan_Doha_Qatar_01_Fajr_Adhan.mp3' },
    { name: 'أذان الدوحة — العصر (قطر)', cat: 'qatar', url: 'https://archive.org/download/adhan.recordings.from.doha.qatar/Adhan_Doha_Qatar_03_Asr_Adhan.mp3' },
    { name: 'أذان الدوحة — المغرب (قطر)', cat: 'qatar', url: 'https://archive.org/download/adhan.recordings.from.doha.qatar/Adhan_Doha_Qatar_04_Maghrib_Adhan.mp3' },
    { name: 'أذان الدوحة — العشاء (قطر)', cat: 'qatar', url: 'https://archive.org/download/adhan.recordings.from.doha.qatar/Adhan_Doha_Qatar_05_Isha_Adhan.mp3' },
    ...Array.from({ length: 21 }, (_, idx) => ({
      name: `أذان مختار رقم ${idx + 1} (IslamCan)`,
      cat: 'general',
      url: `https://www.islamcan.com/audio/adhan/azan${idx + 1}.mp3`
    }))
  ];

  const DEFAULT_STATE = {
    city: 'Jeddah',
    country: 'Saudi Arabia',
    displayLabel: 'جدة، المملكة العربية السعودية',
    lat: 21.4858,
    lon: 39.1925,
    method: 4,
    school: 0,
    hour12: true,
    offsets: { Fajr: 0, Sunrise: 0, Dhuhr: 0, Asr: 0, Maghrib: 0, Isha: 0 },
    selectedAdhanUrl: BASE_ADHAN_TRACKS[0].url,
    selectedAdhanName: BASE_ADHAN_TRACKS[0].name,
    volume: 0.9,
    vibrate: true,
    preReminderMin: 10,
    prayerModes: { Fajr: 'full', Dhuhr: 'full', Asr: 'full', Maghrib: 'full', Isha: 'full' },
    qiyamRemBefore: true,
    qiyamRemAt: true,
    qiyamRemFajr: true
  };

  function readJson(k, fb) {
    try { return JSON.parse(localStorage.getItem(k) || JSON.stringify(fb)); }
    catch { return fb; }
  }
  function saveJson(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
  }
  function toast(msg) {
    if (window.KonApp && typeof window.KonApp.showToast === 'function') window.KonApp.showToast(msg);
  }

  let state = { ...DEFAULT_STATE, ...readJson(STATE_KEY, {}) };
  state.offsets = { ...DEFAULT_STATE.offsets, ...(state.offsets || {}) };
  state.prayerModes = { ...DEFAULT_STATE.prayerModes, ...(state.prayerModes || {}) };

  let adhanFavs = readJson(ADHAN_FAV_KEY, []);
  let adhanLibrary = [...BASE_ADHAN_TRACKS];
  let timingsData = readJson(CACHE_KEY, null); // { timings, hijri, gregorian, fetchedAt }
  let calendarMode = 'today'; // 'today' | 'week' | 'month' | 'ramadan'
  let calendarRows = [];
  let calendarLoading = false;

  let activeTab = 'timings'; // 'timings' | 'qibla' | 'adhan' | 'qiyam' | 'settings'
  let adhanFilter = 'all';
  let adhanSearch = '';
  let adhanAudio = null;
  let playingUrl = '';
  let tickTimer = null;

  // حالة مستشعر القبلة
  let qiblaHeading = null;
  let qiblaSensorActive = false;
  let qiblaSensorBound = false;

  function saveState() { saveJson(STATE_KEY, state); }

  function parseHHMM(raw) {
    const clean = String(raw || '').split(' ')[0].trim();
    const parts = clean.split(':').map(Number);
    if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) return null;
    return parts[0] * 60 + parts[1];
  }

  function applyOffset(raw, key) {
    const mins = parseHHMM(raw);
    if (mins === null) return null;
    const off = Number((state.offsets && state.offsets[key]) || 0);
    return (mins + off + 1440) % 1440;
  }

  function fmtMins(totalMins) {
    if (totalMins === null || totalMins === undefined) return '—';
    const m = ((Math.round(totalMins) % 1440) + 1440) % 1440;
    const h24 = Math.floor(m / 60);
    const min = String(m % 60).padStart(2, '0');
    if (!state.hour12) return `${String(h24).padStart(2, '0')}:${min}`;
    const suffix = h24 >= 12 ? 'م' : 'ص';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${String(h12).padStart(2, '0')}:${min} ${suffix}`;
  }

  function fmtCountdown(sec) {
    const s = Math.max(0, Math.floor(sec));
    const h = String(Math.floor(s / 3600)).padStart(2, '0');
    const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
    const r = String(s % 60).padStart(2, '0');
    return `${h}:${m}:${r}`;
  }

  // حساب اتجاه القبلة والمسافة إلى مكة المكرمة رياضيًا بدقة
  function calcQiblaBearing(lat, lon) {
    const toRad = Math.PI / 180;
    const phi1 = lat * toRad;
    const phi2 = MAKKAH_LAT * toRad;
    const dLon = (MAKKAH_LON - lon) * toRad;
    const y = Math.sin(dLon);
    const x = Math.cos(phi1) * Math.tan(phi2) - Math.sin(phi1) * Math.cos(dLon);
    let deg = Math.atan2(y, x) * (180 / Math.PI);
    return (deg + 360) % 360;
  }

  function calcDistanceKm(lat, lon) {
    const R = 6371;
    const toRad = Math.PI / 180;
    const dLat = (MAKKAH_LAT - lat) * toRad;
    const dLon = (MAKKAH_LON - lon) * toRad;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat * toRad) * Math.cos(MAKKAH_LAT * toRad) * Math.sin(dLon / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  function getNextPrayerInfo() {
    if (!timingsData || !timingsData.timings) return null;
    const now = new Date();
    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const list = ADHAN_PRAYERS.map((p) => {
      const m = applyOffset(timingsData.timings[p.key], p.key);
      return { ...p, mins: m, sec: m !== null ? m * 60 : null };
    }).filter((x) => x.mins !== null);

    let next = list.find((p) => p.sec > nowSec);
    let remainSec = 0;
    if (next) {
      remainSec = next.sec - nowSec;
    } else if (list.length) {
      next = list[0];
      remainSec = (86400 - nowSec) + next.sec;
    }
    return next ? { ...next, remainSec } : null;
  }

  function getTimeOfDayClass() {
    const h = new Date().getHours();
    if (h >= 4 && h < 7) return 'tod-fajr';
    if (h >= 7 && h < 14) return 'tod-day';
    if (h >= 14 && h < 17) return 'tod-asr';
    if (h >= 17 && h < 20) return 'tod-maghrib';
    return 'tod-night';
  }

  function calcQiyam() {
    if (!timingsData || !timingsData.timings) return null;
    const mag = applyOffset(timingsData.timings.Maghrib, 'Maghrib');
    const fajr = applyOffset(timingsData.timings.Fajr, 'Fajr');
    if (mag === null || fajr === null) return null;
    const nightLen = fajr > mag ? (fajr - mag) : (1440 - mag + fajr);
    const midnight = (mag + nightLen / 2) % 1440;
    const lastThird = (mag + (nightLen * 2) / 3) % 1440;

    const now = new Date();
    const nowSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    const ltSec = Math.round(lastThird) * 60;
    const fajrSec = Math.round(fajr) * 60;
    const magSec = Math.round(mag) * 60;

    let inLastThird = false;
    let targetSec = 0;
    let label = 'متبقي على بداية الثلث الأخير';
    if (nowSec >= ltSec && (fajr > mag ? nowSec < fajrSec : true)) {
      inLastThird = true;
      label = 'أنت الآن في الثلث الأخير — متبقي حتى الفجر';
      targetSec = fajrSec > nowSec ? (fajrSec - nowSec) : (86400 - nowSec + fajrSec);
    } else if (nowSec < fajrSec) {
      inLastThird = true;
      label = 'أنت الآن في الثلث الأخير — متبقي حتى الفجر';
      targetSec = fajrSec - nowSec;
    } else {
      targetSec = ltSec > nowSec ? (ltSec - nowSec) : (86400 - nowSec + ltSec);
    }
    return { mag, fajr, midnight, lastThird, nightLen, inLastThird, label, targetSec, magSec };
  }

  // جلب مواقيت حقيقية من Aladhan API
  async function fetchTimings(useCoords = false) {
    try {
      const url = useCoords && state.lat && state.lon
        ? `https://api.aladhan.com/v1/timings?latitude=${state.lat}&longitude=${state.lon}&method=${state.method}&school=${state.school}`
        : `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(state.city)}&country=${encodeURIComponent(state.country)}&method=${state.method}&school=${state.school}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('API');
      const json = await res.json();
      const d = json && json.data;
      if (!d || !d.timings) throw new Error('Data');
      timingsData = {
        timings: d.timings,
        hijri: d.date && d.date.hijri ? `${d.date.hijri.day} ${d.date.hijri.month.ar} ${d.date.hijri.year} هـ` : '',
        gregorian: d.date && d.date.readable ? d.date.readable : '',
        hijriMonth: d.date && d.date.hijri ? Number(d.date.hijri.month.number) : 1,
        hijriYear: d.date && d.date.hijri ? Number(d.date.hijri.year) : 1448,
        fetchedAt: Date.now()
      };
      if (d.meta && d.meta.latitude && d.meta.longitude) {
        state.lat = Number(d.meta.latitude);
        state.lon = Number(d.meta.longitude);
        saveState();
      }
      saveJson(CACHE_KEY, timingsData);
      render();
    } catch {
      if (!timingsData) toast('تعذّر جلب المواقيت الآن — تحقق من الاتصال بالإنترنت');
    }
  }

  async function fetchCalendar(mode) {
    calendarMode = mode;
    if (mode === 'today') { render(); return; }
    calendarLoading = true;
    calendarRows = [];
    render();
    try {
      const now = new Date();
      let url = '';
      if (mode === 'ramadan') {
        const hy = (timingsData && timingsData.hijriYear) || 1448;
        url = `https://api.aladhan.com/v1/hijriCalendarByCity/${hy}/9?city=${encodeURIComponent(state.city)}&country=${encodeURIComponent(state.country)}&method=${state.method}&school=${state.school}`;
      } else {
        url = `https://api.aladhan.com/v1/calendarByCity/${now.getFullYear()}/${now.getMonth() + 1}?city=${encodeURIComponent(state.city)}&country=${encodeURIComponent(state.country)}&method=${state.method}&school=${state.school}`;
      }
      const res = await fetch(url);
      if (!res.ok) throw new Error('API');
      const json = await res.json();
      let rows = (json && Array.isArray(json.data)) ? json.data : [];
      if (mode === 'week') {
        const day = now.getDate();
        const startIdx = Math.max(0, day - 1);
        rows = rows.slice(startIdx, startIdx + 7);
      }
      calendarRows = rows;
    } catch {
      toast('تعذّر تحميل الجدول الزمني — تحقق من الاتصال');
    } finally {
      calendarLoading = false;
      render();
    }
  }

  async function loadAdhanLibrary() {
    const cached = readJson(ADHAN_CACHE_KEY, null);
    if (Array.isArray(cached) && cached.length > 5) {
      adhanLibrary = [...cached, ...BASE_ADHAN_TRACKS.slice(1)];
    }
    try {
      const res = await fetch('https://api.github.com/repos/Kiwifu/adhan-mp3/contents');
      if (!res.ok) return;
      const files = await res.json();
      const mp3List = (Array.isArray(files) ? files : [])
        .filter((f) => f && f.type === 'file' && /\.mp3$/i.test(f.name))
        .map((f) => {
          const clean = f.name.replace(/\.mp3$/i, '').replace(/_/g, ' ');
          const isHaram = /haram|حرم|maki|مكي|madani|مدني|nabawi|نبوي/i.test(clean);
          return {
            name: clean,
            cat: isHaram ? 'haram' : 'general',
            url: `https://cdn.jsdelivr.net/gh/Kiwifu/adhan-mp3@main/${encodeURIComponent(f.name)}`
          };
        });
      if (mp3List.length > 0) {
        saveJson(ADHAN_CACHE_KEY, mp3List);
        adhanLibrary = [...mp3List, ...BASE_ADHAN_TRACKS.slice(1)];
        if (activeTab === 'adhan') render();
      }
    } catch {}
  }

  function detectGPS() {
    if (!navigator.geolocation) { toast('المتصفح لا يدعم تحديد الموقع التلقائي'); return; }
    toast('جارٍ تحديد موقعك...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.lat = pos.coords.latitude;
        state.lon = pos.coords.longitude;
        state.displayLabel = `موقعي الحالي (${state.lat.toFixed(2)}, ${state.lon.toFixed(2)})`;
        saveState();
        fetchTimings(true);
        toast('تم تحديث الموقع والمواقيت ✓');
      },
      () => toast('يرجى السماح بصلاحية الموقع أو اختيار المدينة يدويًا')
    );
  }

  function playAdhanPreview(url, name) {
    if (adhanAudio && playingUrl === url && !adhanAudio.paused) {
      adhanAudio.pause();
      playingUrl = '';
      render();
      return;
    }
    if (adhanAudio) adhanAudio.pause();
    adhanAudio = new Audio(url);
    adhanAudio.volume = Math.max(0, Math.min(1, Number(state.volume) || 0.9));
    playingUrl = url;
    adhanAudio.onended = () => { playingUrl = ''; if (activeTab === 'adhan') render(); };
    adhanAudio.play().catch(() => {
      playingUrl = '';
      toast('تعذّر تشغيل هذا الصوت الآن — جرّب مؤذنًا آخر');
      if (activeTab === 'adhan') render();
    });
    if (name) toast(`تشغيل: ${name}`);
    render();
  }

  // ==================== ربط مستشعر البوصلة الحقيقي ====================
  function onOrientation(ev) {
    let heading = null;
    if (typeof ev.webkitCompassHeading === 'number') {
      heading = ev.webkitCompassHeading;
    } else if (typeof ev.alpha === 'number') {
      heading = (360 - ev.alpha) % 360;
    }
    if (heading !== null && !Number.isNaN(heading)) {
      qiblaHeading = heading;
      qiblaSensorActive = true;
      updateCompassVisual();
    }
  }

  function updateCompassVisual() {
    const ring = document.getElementById('slCompassRing');
    const needle = document.getElementById('slQiblaNeedle');
    const st = document.getElementById('slSensorStatus');
    const bearing = calcQiblaBearing(state.lat, state.lon);
    if (ring && qiblaHeading !== null) {
      ring.style.transform = `rotate(${-qiblaHeading}deg)`;
    }
    if (needle) {
      const rot = qiblaHeading !== null ? (bearing - qiblaHeading) : bearing;
      needle.style.transform = `rotate(${rot}deg)`;
    }
    if (st) {
      st.textContent = qiblaSensorActive ? 'دقيقة (مستشعر حي)' : 'حساب فلكي';
    }
  }

  async function enableCompassSensor() {
    if (typeof DeviceOrientationEvent === 'undefined') {
      toast('هاتفك لا يدعم مستشعر البوصلة — استخدم زاوية القبلة المعروضة');
      return;
    }
    try {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const perm = await DeviceOrientationEvent.requestPermission();
        if (perm !== 'granted') {
          toast('تم رفض إذن البوصلة');
          return;
        }
      }
      if (!qiblaSensorBound) {
        window.addEventListener('deviceorientation', onOrientation, true);
        qiblaSensorBound = true;
      }
      toast('تم تفعيل البوصلة — حرّك الهاتف على شكل ∞ للمعايرة');
    } catch {
      toast('تعذّر تفعيل مستشعر البوصلة');
    }
  }

  // ==================== بناء الشريط العلوي والسفلي ====================
  function renderTopBar(title, subtitle) {
    return `
      <header class="sl-topbar">
        <div class="sl-topbar-title">
          <h2>${title}</h2>
          <span>${subtitle}</span>
        </div>
        ${renderDesktopTabs()}
        <div class="sl-topbar-actions">
          <button type="button" class="sl-icon-pill" id="slQuickLocBtn" title="تحديث الموقع (GPS)">📍</button>
          <button type="button" class="sl-icon-pill ${activeTab === 'settings' ? 'is-active' : ''}" id="slOpenSettingsBtn" title="إعدادات الصلاة">⚙️</button>
        </div>
      </header>
    `;
  }

  const PRAYER_NAV_ITEMS = [
    {
      id: 'home',
      lbl: 'الرئيسية',
      svg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9.5z"/></svg>'
    },
    {
      id: 'timings',
      lbl: 'المواقيت',
      svg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>'
    },
    {
      id: 'qibla',
      lbl: 'القبلة',
      svg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>'
    },
    {
      id: 'adhan',
      lbl: 'الأذان',
      svg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>'
    },
    {
      id: 'qiyam',
      lbl: 'قيام الليل',
      svg: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
    }
  ];

  let bottomNavEl = null;
  let originalBottomItems = [];
  let prayerBottomNodes = [];
  let isBottomNavSwapped = false;

  function ensureBottomNavRefs() {
    if (!bottomNavEl) {
      bottomNavEl = document.querySelector('.bottom-nav');
      if (bottomNavEl) {
        originalBottomItems = Array.from(bottomNavEl.children);
      }
    }
    return bottomNavEl;
  }

  function syncPrayerBottomNavActive() {
    prayerBottomNodes.forEach((btn) => {
      const id = btn.dataset.slbnav;
      btn.classList.toggle('active', id === activeTab);
    });
  }

  function mountPrayerBottomNav() {
    const nav = ensureBottomNavRefs();
    if (!nav || container.hidden) return;
    if (!isBottomNavSwapped) {
      originalBottomItems.forEach((el) => {
        el.dataset.slPrevHidden = el.hidden ? '1' : '0';
        el.hidden = true;
        el.style.display = 'none';
      });
      prayerBottomNodes = PRAYER_NAV_ITEMS.map((it) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'bottom-item sl-bnav-item';
        btn.dataset.slbnav = it.id;
        btn.innerHTML = `<span class="bottom-icon" aria-hidden="true">${it.svg}</span><span class="bottom-label">${it.lbl}</span>`;
        btn.addEventListener('click', () => {
          if (it.id === 'home') {
            unmountPrayerBottomNav();
            const homeLink = document.querySelector('.sidebar [data-nav="home"], .bottom-nav [data-nav="home"]');
            if (homeLink) homeLink.click();
            else window.location.hash = '#home';
            return;
          }
          activeTab = it.id;
          render();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        nav.appendChild(btn);
        return btn;
      });
      isBottomNavSwapped = true;
    }
    syncPrayerBottomNavActive();
  }

  function unmountPrayerBottomNav() {
    if (!isBottomNavSwapped) return;
    prayerBottomNodes.forEach((node) => node.remove());
    prayerBottomNodes = [];
    originalBottomItems.forEach((el) => {
      if (el.dataset.slPrevHidden !== '1') el.hidden = false;
      el.style.display = '';
      delete el.dataset.slPrevHidden;
    });
    isBottomNavSwapped = false;
  }

  function renderDesktopTabs() {
    const items = PRAYER_NAV_ITEMS.filter((it) => it.id !== 'home');
    return `
      <nav class="sl-desktop-tabs" aria-label="تبويبات قسم الصلاة">
        ${items.map((it) => `
          <button type="button" class="sl-dtab-btn ${activeTab === it.id ? 'is-active' : ''}" data-sltab="${it.id}">
            <span class="ico" aria-hidden="true">${it.svg}</span>
            <span>${it.lbl}</span>
          </button>
        `).join('')}
      </nav>
    `;
  }

  // ==================== 1) صفحة مواقيت الصلاة ====================
  function renderTimingsPage() {
    const next = getNextPrayerInfo();
    const hijri = (timingsData && timingsData.hijri) || '—';
    const greg = (timingsData && timingsData.gregorian) || new Date().toLocaleDateString('ar-SA');
    const todCls = getTimeOfDayClass();

    const todayCards = PRAYERS_LIST.map((p) => {
      const m = timingsData && timingsData.timings ? applyOffset(timingsData.timings[p.key], p.key) : null;
      const isNext = next && next.key === p.key;
      return `
        <div class="sl-time-item ${isNext ? 'is-next' : ''}">
          <span class="sl-time-name"><span>${p.icon}</span><span>${p.name}</span></span>
          <span class="sl-time-val">${fmtMins(m)}</span>
        </div>
      `;
    }).join('');

    let extraBody = '';
    if (calendarMode !== 'today') {
      if (calendarLoading) {
        extraBody = '<p class="sl-empty">جارٍ تحميل الجدول الزمني الحقيقي...</p>';
      } else if (!calendarRows.length) {
        extraBody = '<p class="sl-empty">لا توجد بيانات متاحة الآن.</p>';
      } else {
        const todayD = new Date().getDate();
        extraBody = `
          <div class="sl-cal-table-wrap">
            <table class="sl-cal-table">
              <thead>
                <tr><th>اليوم</th><th>الفجر</th><th>الشروق</th><th>الظهر</th><th>العصر</th><th>المغرب</th><th>العشاء</th></tr>
              </thead>
              <tbody>
                ${calendarRows.map((row) => {
                  const dNum = Number(row.date && row.date.gregorian ? row.date.gregorian.day : 0);
                  const dLabel = calendarMode === 'ramadan'
                    ? `${row.date.hijri.day} رمضان`
                    : `${row.date.gregorian.day}/${row.date.gregorian.month.number}`;
                  const t = row.timings || {};
                  return `<tr class="${calendarMode !== 'ramadan' && dNum === todayD ? 'is-today' : ''}">
                    <td>${dLabel}</td>
                    <td>${fmtMins(parseHHMM(t.Fajr))}</td>
                    <td>${fmtMins(parseHHMM(t.Sunrise))}</td>
                    <td>${fmtMins(parseHHMM(t.Dhuhr))}</td>
                    <td>${fmtMins(parseHHMM(t.Asr))}</td>
                    <td>${fmtMins(parseHHMM(t.Maghrib))}</td>
                    <td>${fmtMins(parseHHMM(t.Isha))}</td>
                  </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        `;
      }
    }

    return `
      ${renderTopBar('مواقيت الصلاة', `${state.displayLabel}`)}

      <section class="sl-hero ${todCls}">
        <div class="sl-hero-meta">
          <span>🗓️ ${greg}</span>
          <span>🌙 ${hijri}</span>
        </div>
        <span class="sl-hero-label">الصلاة القادمة</span>
        <h3 class="sl-hero-prayer">${next ? `${next.icon} ${next.name}` : '—'}</h3>
        <div class="sl-hero-time">${next ? fmtMins(next.mins) : 'جارٍ الحساب...'}</div>
        <div class="sl-countdown" id="slNextCountdown">${next ? fmtCountdown(next.remainSec) : '--:--:--'}</div>
        <div class="sl-hero-sub">${next ? `متبقي على أذان ${next.name}` : 'تحقق من الاتصال لجلب المواقيت الحقيقية'}</div>
      </section>

      <section class="sl-card">
        <div class="sl-card-head">
          <h3>مواقيت اليوم</h3>
          <button type="button" class="sl-btn" id="slRefreshTimings">↺ تحديث</button>
        </div>
        <div class="sl-times-grid">${todayCards}</div>
      </section>

      <section class="sl-card">
        <div class="sl-chips">
          <button type="button" class="sl-chip ${calendarMode === 'today' ? 'is-active' : ''}" data-slcal="today">اليوم</button>
          <button type="button" class="sl-chip ${calendarMode === 'week' ? 'is-active' : ''}" data-slcal="week">الأسبوع</button>
          <button type="button" class="sl-chip ${calendarMode === 'month' ? 'is-active' : ''}" data-slcal="month">الشهر</button>
          <button type="button" class="sl-chip ${calendarMode === 'ramadan' ? 'is-active' : ''}" data-slcal="ramadan">إمساكية رمضان</button>
        </div>
        ${extraBody || '<p class="sl-note">اختر الأسبوع أو الشهر أو إمساكية رمضان لعرض الجدول الحقيقي من Aladhan API.</p>'}
      </section>

      <section class="sl-card">
        <div class="sl-loc-bar">
          <div class="sl-loc-info">
            <strong>📍 ${state.displayLabel}</strong>
            <span>${(METHODS.find((m) => m.id === Number(state.method)) || METHODS[0]).name}</span>
          </div>
          <button type="button" class="sl-btn sl-btn-primary" id="slChangeCityBtn">تغيير المدينة</button>
        </div>
      </section>
    `;
  }

  // ==================== 2) صفحة القبلة ====================
  function renderQiblaPage() {
    const bearing = Math.round(calcQiblaBearing(state.lat, state.lon));
    const dist = calcDistanceKm(state.lat, state.lon);
    const rot = qiblaHeading !== null ? (bearing - qiblaHeading) : bearing;
    const mapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${state.lat},${state.lon}&destination=${MAKKAH_LAT},${MAKKAH_LON}`;

    return `
      ${renderTopBar('اتجاه القبلة', state.displayLabel)}

      <section class="sl-qibla-stage">
        <div class="sl-compass">
          <div class="sl-compass-ring" id="slCompassRing" style="transform:rotate(${qiblaHeading !== null ? -qiblaHeading : 0}deg);">
            <span class="sl-dir n">N</span>
            <span class="sl-dir e">E</span>
            <span class="sl-dir s">S</span>
            <span class="sl-dir w">W</span>
          </div>
          <div class="sl-qibla-needle" id="slQiblaNeedle" style="transform:rotate(${rot}deg);">
            <div class="sl-qibla-arrow"></div>
          </div>
          <div class="sl-compass-center">🕋</div>
        </div>

        <div class="sl-qibla-stats">
          <div class="sl-qstat"><strong>${bearing}°</strong><span>زاوية القبلة</span></div>
          <div class="sl-qstat"><strong>${dist} كم</strong><span>المسافة لمكة</span></div>
          <div class="sl-qstat"><strong id="slSensorStatus">${qiblaSensorActive ? 'دقيقة' : 'فلكي'}</strong><span>الحالة</span></div>
        </div>
      </section>

      <section class="sl-card">
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;justify-content:center;">
          <button type="button" class="sl-btn sl-btn-gold" id="slEnableCompass">🧭 تفعيل / معايرة البوصلة</button>
          <button type="button" class="sl-btn sl-btn-primary" id="slQiblaGPS">📍 تحديث موقعي</button>
          <a href="${mapsUrl}" target="_blank" rel="noopener" class="sl-btn" style="text-decoration:none;">🗺️ خريطة اتجاه مكة</a>
        </div>
        <p class="sl-note" style="text-align:center;margin-top:0.7rem;">
          للمعايرة: حرّك الهاتف بلطف على شكل رقم <strong>∞</strong> بعيدًا عن المعادن. عند عدم توفر مستشعر بوصلة على الجهاز تبقى الزاوية المحسوبة رياضيًا (${bearing}° من الشمال) دقيقة تمامًا.
        </p>
      </section>
    `;
  }

  // ==================== 3) صفحة الأذان ====================
  function renderAdhanPage() {
    const q = adhanSearch.trim().toLowerCase();
    const filtered = adhanLibrary.filter((item) => {
      if (adhanFilter === 'fav' && !adhanFavs.includes(item.url)) return false;
      if (adhanFilter === 'haram' && item.cat !== 'haram') return false;
      if (adhanFilter === 'qatar' && item.cat !== 'qatar') return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    }).slice(0, 60);

    const isNowPlaying = playingUrl === state.selectedAdhanUrl;

    return `
      ${renderTopBar('الأذان والمؤذنون', `${adhanLibrary.length} صوت أذان متاح`)}

      <section class="sl-adhan-now">
        <div style="min-width:0;">
          <small>صوت الأذان المختار حاليًا</small>
          <strong>${state.selectedAdhanName}</strong>
        </div>
        <button type="button" class="sl-play-circle" id="slPlayCurrentAdhan" title="تشغيل / إيقاف">${isNowPlaying ? '⏸' : '▶'}</button>
      </section>

      <section class="sl-card">
        <div class="sl-card-head"><h3>مكتبة المؤذنين</h3></div>
        <input type="search" class="sl-input sl-input-full" id="slAdhanSearch" value="${adhanSearch}" placeholder="ابحث باسم المؤذن أو الحرم..." />
        <div class="sl-chips">
          <button type="button" class="sl-chip ${adhanFilter === 'all' ? 'is-active' : ''}" data-slaf="all">الكل</button>
          <button type="button" class="sl-chip ${adhanFilter === 'fav' ? 'is-active' : ''}" data-slaf="fav">♥ المفضلة (${adhanFavs.length})</button>
          <button type="button" class="sl-chip ${adhanFilter === 'haram' ? 'is-active' : ''}" data-slaf="haram">الحرمين</button>
          <button type="button" class="sl-chip ${adhanFilter === 'qatar' ? 'is-active' : ''}" data-slaf="qatar">الدوحة</button>
        </div>
        <div class="sl-muezzin-grid">
          ${filtered.map((item) => {
            const isSel = state.selectedAdhanUrl === item.url;
            const isFav = adhanFavs.includes(item.url);
            const isPl = playingUrl === item.url;
            return `
              <div class="sl-muz-card ${isSel ? 'is-selected' : ''}">
                <div class="sl-muz-name">${item.name}</div>
                <div class="sl-muz-actions">
                  <button type="button" class="sl-btn" data-slplay="${item.url}" data-slpname="${item.name.replace(/"/g, '')}">${isPl ? '⏸ إيقاف' : '▶ معاينة'}</button>
                  <button type="button" class="sl-btn ${isSel ? 'sl-btn-gold' : ''}" data-slsel="${item.url}" data-slsname="${item.name.replace(/"/g, '')}">${isSel ? '✓ مختار' : 'اختيار'}</button>
                  <button type="button" class="sl-fav-btn ${isFav ? 'is-fav' : ''}" data-slfav="${item.url}" title="مفضلة">${isFav ? '♥' : '♡'}</button>
                </div>
              </div>
            `;
          }).join('') || '<p class="sl-empty">لا توجد أصوات مطابقة لبحثك.</p>'}
        </div>
      </section>

      <section class="sl-card">
        <div class="sl-card-head"><h3>تخصيص الأذان لكل صلاة</h3></div>
        ${ADHAN_PRAYERS.map((p) => `
          <div class="sl-setting-row">
            <span>${p.icon} أذان ${p.name}</span>
            <select class="sl-select" data-slpmode="${p.key}">
              <option value="full" ${state.prayerModes[p.key] === 'full' ? 'selected' : ''}>أذان كامل</option>
              <option value="short" ${state.prayerModes[p.key] === 'short' ? 'selected' : ''}>تنبيه مختصر</option>
              <option value="silent" ${state.prayerModes[p.key] === 'silent' ? 'selected' : ''}>صامت</option>
            </select>
          </div>
        `).join('')}
        <div class="sl-setting-row">
          <span>⏰ التنبيه المسبق قبل الأذان</span>
          <select class="sl-select" id="slPreReminder">
            <option value="0" ${Number(state.preReminderMin) === 0 ? 'selected' : ''}>بدون</option>
            <option value="5" ${Number(state.preReminderMin) === 5 ? 'selected' : ''}>5 دقائق</option>
            <option value="10" ${Number(state.preReminderMin) === 10 ? 'selected' : ''}>10 دقائق</option>
            <option value="15" ${Number(state.preReminderMin) === 15 ? 'selected' : ''}>15 دقيقة</option>
          </select>
        </div>
        <div class="sl-setting-row">
          <span>🔊 مستوى الصوت</span>
          <input type="range" id="slVolRange" min="0" max="1" step="0.05" value="${state.volume}" />
        </div>
        <div class="sl-setting-row">
          <span>📳 الاهتزاز عند التنبيه</span>
          <input type="checkbox" class="sl-toggle" id="slVibrate" ${state.vibrate ? 'checked' : ''} />
        </div>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;margin-top:0.75rem;">
          <button type="button" class="sl-btn sl-btn-primary" id="slTestAdhan">🔊 اختبار صوت الأذان</button>
          <button type="button" class="sl-btn" id="slEnableNotif">🔔 تفعيل الإشعارات</button>
        </div>
      </section>
    `;
  }

  // ==================== 4) صفحة قيام الليل ====================
  function renderQiyamPage() {
    const q = calcQiyam();
    return `
      ${renderTopBar('قيام الليل', 'الحساب الشرعي من المغرب إلى الفجر')}

      <section class="sl-qiyam-hero">
        <span class="sl-hero-label">الثلث الأخير من الليل</span>
        <div class="sl-countdown" id="slQiyamCountdown">${q ? fmtCountdown(q.targetSec) : '--:--:--'}</div>
        <div class="sl-hero-sub">${q ? q.label : 'جلب المواقيت أولًا لحساب أوقات الليل بدقة'}</div>

        <div class="sl-qiyam-cards">
          <div class="sl-qiyam-mini">
            <strong>${q ? fmtMins(q.midnight) : '—'}</strong>
            <span>منتصف الليل الشرعي</span>
          </div>
          <div class="sl-qiyam-mini">
            <strong>${q ? fmtMins(q.lastThird) : '—'}</strong>
            <span>بداية الثلث الأخير</span>
          </div>
          <div class="sl-qiyam-mini">
            <strong>${q ? fmtMins(q.fajr) : '—'}</strong>
            <span>وقت الفجر</span>
          </div>
        </div>
      </section>

      <section class="sl-ayah-card">
        <strong style="font-size:0.84rem;color:var(--accent);">فضل قيام الليل</strong>
        <p>﴿ وَمِنَ اللَّيْلِ فَتَهَجَّدْ بِهِ نَافِلَةً لَّكَ عَسَىٰ أَن يَبْعَثَكَ رَبُّكَ مَقَامًا مَّحْمُودًا ﴾</p>
      </section>

      <section class="sl-card">
        <div class="sl-card-head">
          <h3>تذكيرات قيام الليل</h3>
          <button type="button" class="sl-btn" id="slDisableQiyamRem">إيقاف الكل</button>
        </div>
        <label class="sl-setting-row">
          <span>تذكير قبل بداية الثلث الأخير</span>
          <input type="checkbox" class="sl-toggle" id="slQrBefore" ${state.qiyamRemBefore ? 'checked' : ''} />
        </label>
        <label class="sl-setting-row">
          <span>تذكير عند بداية الثلث الأخير</span>
          <input type="checkbox" class="sl-toggle" id="slQrAt" ${state.qiyamRemAt ? 'checked' : ''} />
        </label>
        <label class="sl-setting-row">
          <span>تذكير قبل الفجر</span>
          <input type="checkbox" class="sl-toggle" id="slQrFajr" ${state.qiyamRemFajr ? 'checked' : ''} />
        </label>
      </section>
    `;
  }

  // ==================== 5) صفحة إعدادات الصلاة المستقلة ====================
  function renderSettingsPage() {
    return `
      ${renderTopBar('إعدادات الصلاة', 'تخصيص الحساب والموقع والعرض')}

      <section class="sl-card">
        <div class="sl-card-head"><h3>إعدادات الحساب</h3></div>
        <div class="sl-setting-row">
          <span>طريقة الحساب</span>
          <select class="sl-select" id="slMethodSel">
            ${METHODS.map((m) => `<option value="${m.id}" ${Number(state.method) === m.id ? 'selected' : ''}>${m.name}</option>`).join('')}
          </select>
        </div>
        <div class="sl-setting-row">
          <span>المذهب الفقهي للعصر</span>
          <select class="sl-select" id="slSchoolSel">
            <option value="0" ${Number(state.school) === 0 ? 'selected' : ''}>الجمهور (الشافعي / المالكي / الحنبلي)</option>
            <option value="1" ${Number(state.school) === 1 ? 'selected' : ''}>الحنفي</option>
          </select>
        </div>
        <div class="sl-setting-row">
          <span>تنسيق الساعة</span>
          <select class="sl-select" id="slHourSel">
            <option value="12" ${state.hour12 ? 'selected' : ''}>12 ساعة (ص / م)</option>
            <option value="24" ${!state.hour12 ? 'selected' : ''}>24 ساعة</option>
          </select>
        </div>
      </section>

      <section class="sl-card">
        <div class="sl-card-head"><h3>تعديل فروق الدقائق (±15 دقيقة)</h3></div>
        ${PRAYERS_LIST.map((p) => `
          <div class="sl-setting-row">
            <span>${p.icon} ${p.name}</span>
            <input type="number" class="sl-input" style="width:82px;text-align:center;" min="-15" max="15" value="${Number(state.offsets[p.key] || 0)}" data-sloff="${p.key}" />
          </div>
        `).join('')}
      </section>

      <section class="sl-card">
        <div class="sl-card-head"><h3>إعدادات الموقع</h3></div>
        <div style="display:flex;gap:0.45rem;margin-bottom:0.55rem;flex-wrap:wrap;">
          <input type="text" class="sl-input" id="slCityInp" value="${state.city}" placeholder="City (مثال: Jeddah)" style="flex:1;min-width:130px;" />
          <input type="text" class="sl-input" id="slCountryInp" value="${state.country}" placeholder="Country (مثال: Saudi Arabia)" style="flex:1;min-width:130px;" />
          <button type="button" class="sl-btn sl-btn-primary" id="slSaveCityBtn">حفظ</button>
        </div>
        <button type="button" class="sl-btn sl-btn-gold" id="slSettingsGPS">📍 تحديد الموقع تلقائيًا (GPS)</button>
        <div class="sl-preset-grid">
          ${PRESET_CITIES.map((c) => `<button type="button" class="sl-chip" data-slpreset="${c.city}|${c.country}|${c.label}|${c.lat}|${c.lon}">${c.label}</button>`).join('')}
        </div>
      </section>

      <div style="text-align:center;">
        <button type="button" class="sl-btn sl-btn-primary" id="slBackFromSettings">← العودة إلى مواقيت الصلاة</button>
      </div>
    `;
  }

  // ==================== الرندر والربط ====================
  function render() {
    let body = '';
    if (activeTab === 'timings') body = renderTimingsPage();
    else if (activeTab === 'qibla') body = renderQiblaPage();
    else if (activeTab === 'adhan') body = renderAdhanPage();
    else if (activeTab === 'qiyam') body = renderQiyamPage();
    else body = renderSettingsPage();

    container.innerHTML = `<div class="sl-wrap">${body}</div>`;
    if (!container.hidden) {
      mountPrayerBottomNav();
    }
    bindEvents();
  }

  function bindEvents() {
    container.querySelectorAll('[data-sltab]').forEach((b) => {
      b.onclick = () => { activeTab = b.dataset.sltab; render(); };
    });

    const settingsBtn = document.getElementById('slOpenSettingsBtn');
    if (settingsBtn) settingsBtn.onclick = () => { activeTab = activeTab === 'settings' ? 'timings' : 'settings'; render(); };
    const quickLoc = document.getElementById('slQuickLocBtn');
    if (quickLoc) quickLoc.onclick = detectGPS;

    const refreshBtn = document.getElementById('slRefreshTimings');
    if (refreshBtn) refreshBtn.onclick = () => { toast('جارٍ تحديث المواقيت...'); fetchTimings(false); };
    const changeCity = document.getElementById('slChangeCityBtn');
    if (changeCity) changeCity.onclick = () => { activeTab = 'settings'; render(); };
    container.querySelectorAll('[data-slcal]').forEach((b) => {
      b.onclick = () => fetchCalendar(b.dataset.slcal);
    });

    // القبلة
    const compBtn = document.getElementById('slEnableCompass');
    if (compBtn) compBtn.onclick = enableCompassSensor;
    const qGps = document.getElementById('slQiblaGPS');
    if (qGps) qGps.onclick = detectGPS;

    // الأذان
    const playCur = document.getElementById('slPlayCurrentAdhan');
    if (playCur) playCur.onclick = () => playAdhanPreview(state.selectedAdhanUrl, state.selectedAdhanName);
    const sInp = document.getElementById('slAdhanSearch');
    if (sInp) {
      sInp.oninput = () => { adhanSearch = sInp.value; const pos = sInp.selectionStart; render(); const ne = document.getElementById('slAdhanSearch'); if (ne) { ne.focus(); ne.setSelectionRange(pos, pos); } };
    }
    container.querySelectorAll('[data-slaf]').forEach((b) => {
      b.onclick = () => { adhanFilter = b.dataset.slaf; render(); };
    });
    container.querySelectorAll('[data-slplay]').forEach((b) => {
      b.onclick = () => playAdhanPreview(b.dataset.slplay, b.dataset.slpname);
    });
    container.querySelectorAll('[data-slsel]').forEach((b) => {
      b.onclick = () => {
        state.selectedAdhanUrl = b.dataset.slsel;
        state.selectedAdhanName = b.dataset.slsname;
        saveState();
        toast(`تم اختيار: ${state.selectedAdhanName} ✓`);
        render();
      };
    });
    container.querySelectorAll('[data-slfav]').forEach((b) => {
      b.onclick = () => {
        const u = b.dataset.slfav;
        adhanFavs = adhanFavs.includes(u) ? adhanFavs.filter((x) => x !== u) : adhanFavs.concat(u);
        saveJson(ADHAN_FAV_KEY, adhanFavs);
        render();
      };
    });
    container.querySelectorAll('[data-slpmode]').forEach((sel) => {
      sel.onchange = () => { state.prayerModes[sel.dataset.slpmode] = sel.value; saveState(); toast('تم حفظ التخصيص ✓'); };
    });
    const preR = document.getElementById('slPreReminder');
    if (preR) preR.onchange = () => { state.preReminderMin = Number(preR.value); saveState(); };
    const volR = document.getElementById('slVolRange');
    if (volR) volR.oninput = () => { state.volume = Number(volR.value); if (adhanAudio) adhanAudio.volume = state.volume; saveState(); };
    const vib = document.getElementById('slVibrate');
    if (vib) vib.onchange = () => { state.vibrate = vib.checked; saveState(); };
    const testA = document.getElementById('slTestAdhan');
    if (testA) testA.onclick = () => playAdhanPreview(state.selectedAdhanUrl, state.selectedAdhanName);
    const notif = document.getElementById('slEnableNotif');
    if (notif) {
      notif.onclick = async () => {
        if (!('Notification' in window)) { toast('المتصفح لا يدعم الإشعارات'); return; }
        const p = await Notification.requestPermission();
        toast(p === 'granted' ? 'تم تفعيل الإشعارات ✓' : 'تم رفض إذن الإشعارات');
      };
    }

    // قيام الليل
    const qb = document.getElementById('slQrBefore'); if (qb) qb.onchange = () => { state.qiyamRemBefore = qb.checked; saveState(); };
    const qa = document.getElementById('slQrAt'); if (qa) qa.onchange = () => { state.qiyamRemAt = qa.checked; saveState(); };
    const qf = document.getElementById('slQrFajr'); if (qf) qf.onchange = () => { state.qiyamRemFajr = qf.checked; saveState(); };
    const qOff = document.getElementById('slDisableQiyamRem');
    if (qOff) qOff.onclick = () => { state.qiyamRemBefore = false; state.qiyamRemAt = false; state.qiyamRemFajr = false; saveState(); toast('تم إيقاف تذكيرات قيام الليل'); render(); };

    // الإعدادات
    const mSel = document.getElementById('slMethodSel');
    if (mSel) mSel.onchange = () => { state.method = Number(mSel.value); saveState(); fetchTimings(false); toast('تم تحديث طريقة الحساب'); };
    const scSel = document.getElementById('slSchoolSel');
    if (scSel) scSel.onchange = () => { state.school = Number(scSel.value); saveState(); fetchTimings(false); toast('تم تحديث المذهب الفقهي'); };
    const hSel = document.getElementById('slHourSel');
    if (hSel) hSel.onchange = () => { state.hour12 = hSel.value === '12'; saveState(); render(); };
    container.querySelectorAll('[data-sloff]').forEach((inp) => {
      inp.onchange = () => {
        const v = Math.max(-15, Math.min(15, Number(inp.value) || 0));
        state.offsets[inp.dataset.sloff] = v;
        saveState();
        toast('تم حفظ فرق الدقائق ✓');
      };
    });
    const saveCity = document.getElementById('slSaveCityBtn');
    if (saveCity) {
      saveCity.onclick = () => {
        const c = (document.getElementById('slCityInp').value || '').trim();
        const co = (document.getElementById('slCountryInp').value || '').trim();
        if (!c || !co) { toast('أدخل اسم المدينة والدولة'); return; }
        state.city = c; state.country = co; state.displayLabel = `${c}، ${co}`;
        saveState(); fetchTimings(false); toast('تم تحديث المدينة ✓');
      };
    }
    const sGps = document.getElementById('slSettingsGPS');
    if (sGps) sGps.onclick = detectGPS;
    container.querySelectorAll('[data-slpreset]').forEach((b) => {
      b.onclick = () => {
        const [city, country, label, lat, lon] = b.dataset.slpreset.split('|');
        state.city = city; state.country = country; state.displayLabel = `${label}، ${country}`;
        state.lat = Number(lat); state.lon = Number(lon);
        saveState(); fetchTimings(true); toast(`تم اختيار ${label} ✓`);
      };
    });
    const backS = document.getElementById('slBackFromSettings');
    if (backS) backS.onclick = () => { activeTab = 'timings'; render(); };
  }

  function startTicker() {
    if (tickTimer) clearInterval(tickTimer);
    tickTimer = setInterval(() => {
      const nextEl = document.getElementById('slNextCountdown');
      if (nextEl) {
        const n = getNextPrayerInfo();
        if (n) nextEl.textContent = fmtCountdown(n.remainSec);
      }
      const qEl = document.getElementById('slQiyamCountdown');
      if (qEl) {
        const q = calcQiyam();
        if (q) qEl.textContent = fmtCountdown(q.targetSec);
      }
    }, 1000);
  }

  // التهيئة الأولية
  render();
  startTicker();
  fetchTimings(false);
  loadAdhanLibrary();

  window.KonPrayerModule = {
    onShow: () => {
      render();
      mountPrayerBottomNav();
    },
    onHide: () => {
      unmountPrayerBottomNav();
      if (adhanAudio) { adhanAudio.pause(); playingUrl = ''; }
    }
  };
})();