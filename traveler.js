/* قسم المسافر — ملف مستقل (traveler.js) */
(function () {
  const container = document.getElementById('view-traveler');
  if (!container) return;

  const AIRPORTS = [
    { code: 'JED', name: 'جدة (JED)', lat: 21.6796, lng: 39.1565 },
    { code: 'RUH', name: 'الرياض (RUH)', lat: 24.9576, lng: 46.6988 },
    { code: 'CAI', name: 'القاهرة (CAI)', lat: 30.1219, lng: 31.4056 },
    { code: 'DXB', name: 'دبي (DXB)', lat: 25.2532, lng: 55.3657 },
    { code: 'DOH', name: 'الدوحة (DOH)', lat: 25.2731, lng: 51.6081 },
    { code: 'IST', name: 'إسطنبول (IST)', lat: 41.2753, lng: 28.7519 },
    { code: 'LHR', name: 'لندن (LHR)', lat: 51.4700, lng: -0.4543 },
    { code: 'CDG', name: 'باريس (CDG)', lat: 49.0097, lng: 2.5479 },
    { code: 'JFK', name: 'نيويورك (JFK)', lat: 40.6413, lng: -73.7781 },
    { code: 'KUL', name: 'كوالالمبور (KUL)', lat: 2.7456, lng: 101.7072 }
  ];

  const MUSLIM_COUNTRY_CODES = new Set([
    'SA', 'EG', 'AE', 'KW', 'QA', 'BH', 'OM', 'JO', 'PS', 'LB', 'SY', 'IQ',
    'YE', 'MA', 'DZ', 'TN', 'LY', 'SD', 'MR', 'SO', 'DJ', 'KM', 'TR', 'ID',
    'MY', 'BN', 'PK', 'BD', 'AF', 'UZ', 'KZ', 'AZ'
  ]);

  const TRAVEL_ADHKAR = [
    {
      title: 'دعاء الركوب والسفر',
      text: 'اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، اللَّهُ أَكْبَرُ، ﴿ سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَٰذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَىٰ رَبِّنَا لَمُنقَلِبُونَ ﴾. اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَٰذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَٰذَا وَاطْوِ عَنَّا بُعْدَهُ.'
    },
    {
      title: 'دعاء دخول القرية أو المدينة',
      text: 'اللَّهُمَّ رَبَّ السَّمَاوَاتِ السَّبْعِ وَمَا أَظْلَلْنَ، وَرَبَّ الْأَرَضِينَ السَّبْعِ وَمَا أَقْلَلْنَ، وَرَبَّ الشَّيَاطِينِ وَمَا أَضْلَلْنَ، وَرَبَّ الرِّيَاحِ وَمَا ذَرَيْنَ، أَسْأَلُكَ خَيْرَ هَٰذِهِ الْقَرْيَةِ وَخَيْرَ أَهْلِهَا، وَأَعُوذُ بِكَ مِنْ شَرِّهَا وَشَرِّ أَهْلِهَا وَشَرِّ مَا فِيهَا.'
    },
    {
      title: 'دعاء الرجوع من السفر',
      text: 'آيِبُونَ تَائِبُونَ عَابِدُونَ لِرَبِّنَا حَامِدُونَ.'
    }
  ];

  function toast(msg) {
    if (window.KonApp && typeof window.KonApp.showToast === 'function') {
      window.KonApp.showToast(msg);
    }
  }

  container.innerHTML = `
    <div class="traveler-header">
      <div>
        <h2>✈️ قسم المسافر</h2>
        <p>مواقيت الصلاة في الطائرة، حاسبة «تلحق الصلاة؟»، المساجد والمطاعم الحلال، وأذكار السفر</p>
      </div>
      <button type="button" class="back-home-btn" id="travelerBackHomeBtn">🏠 العودة للرئيسية</button>
    </div>

    <div class="traveler-grid">
      <!-- 1. مواقيت الصلاة في الطائرة -->
      <section class="traveler-card" aria-label="مواقيت الصلاة في الطائرة">
        <h3>🛫 مواقيت الصلاة في الطائرة</h3>
        <p class="traveler-card-sub">أدخل رقم رحلتك أو مسار الإقلاع والوصول لحساب أوقات الصلاة أثناء التحليق.</p>

        <input type="text" id="flightNumberInput" class="prayer-input" placeholder="رقم الرحلة (اختياري، مثال: SV115 أو MS985)" />
        <div class="flight-form-grid">
          <div class="field-group">
            <label for="depAirportSelect">مطار الإقلاع:</label>
            <select id="depAirportSelect" class="prayer-select"></select>
          </div>
          <div class="field-group">
            <label for="arrAirportSelect">مطار الوصول:</label>
            <select id="arrAirportSelect" class="prayer-select"></select>
          </div>
          <div class="field-group">
            <label for="depTimeInput">وقت الإقلاع:</label>
            <input type="time" id="depTimeInput" class="prayer-input" value="14:00" />
          </div>
          <div class="field-group">
            <label for="flightHoursInput">مدة الرحلة (ساعات):</label>
            <input type="number" id="flightHoursInput" class="prayer-input" min="1" max="20" step="0.5" value="5" />
          </div>
        </div>

        <button type="button" id="calcFlightPrayersBtn" class="prayer-btn prayer-btn-accent">✈️ احسب صلوات الرحلة</button>
        <div id="flightPrayersResults" class="flight-results-list"></div>
      </section>

      <!-- 2. حاسبة تلحق الصلاة؟ -->
      <section class="traveler-card" aria-label="تلحق الصلاة؟">
        <h3>⏱️ حاسبة «تلحق الصلاة؟»</h3>
        <p class="traveler-card-sub">نحدد أقرب مسجد لموقعك ونحسب وقت المشي مقارنةً بالوقت المتبقي على الإقامة.</p>

        <button type="button" id="checkCatchPrayerBtn" class="prayer-btn prayer-btn-accent">📍 افحص موقعي الآن</button>
        <div id="catchPrayerResult" class="catch-result-box" hidden></div>
      </section>

      <!-- 3. أقرب المساجد والمطاعم الحلال -->
      <section class="traveler-card" aria-label="المساجد والمطاعم الحلال">
        <h3>🕌 المساجد والمطاعم الحلال</h3>
        <p id="halalCountryNote" class="traveler-card-sub">
          تظهر المطاعم الحلال تلقائياً عند سفرك لدولة غير إسلامية، وتُخفى في الدول الإسلامية لعدم الحاجة.
        </p>

        <div class="adhan-actions">
          <button type="button" id="findNearbyPlacesBtn" class="prayer-btn prayer-btn-accent">📍 استكشف حولي</button>
        </div>
        <div id="nearbyPlacesList" class="places-list"></div>
      </section>
    </div>

    <!-- 4. أذكار السفر -->
    <section class="travel-adhkar-card" aria-label="أذكار السفر">
      <h3>🤲 أذكار السفر والطريق</h3>
      <div id="travelAdhkarGrid" class="travel-dhikr-grid"></div>
    </section>
  `;

  const backHomeBtn = document.getElementById('travelerBackHomeBtn');
  const depAirportSelect = document.getElementById('depAirportSelect');
  const arrAirportSelect = document.getElementById('arrAirportSelect');
  const flightNumberInput = document.getElementById('flightNumberInput');
  const depTimeInput = document.getElementById('depTimeInput');
  const flightHoursInput = document.getElementById('flightHoursInput');
  const calcFlightBtn = document.getElementById('calcFlightPrayersBtn');
  const flightResultsEl = document.getElementById('flightPrayersResults');
  const checkCatchBtn = document.getElementById('checkCatchPrayerBtn');
  const catchResultEl = document.getElementById('catchPrayerResult');
  const findNearbyBtn = document.getElementById('findNearbyPlacesBtn');
  const halalCountryNote = document.getElementById('halalCountryNote');
  const nearbyPlacesList = document.getElementById('nearbyPlacesList');
  const travelAdhkarGrid = document.getElementById('travelAdhkarGrid');

  backHomeBtn.addEventListener('click', () => {
    if (window.KonApp && typeof window.KonApp.switchView === 'function') {
      window.KonApp.switchView('home');
    }
  });

  // تعبئة المطارات
  AIRPORTS.forEach((a) => {
    const opt1 = document.createElement('option');
    opt1.value = a.code;
    opt1.textContent = a.name;
    depAirportSelect.appendChild(opt1);

    const opt2 = document.createElement('option');
    opt2.value = a.code;
    opt2.textContent = a.name;
    arrAirportSelect.appendChild(opt2);
  });
  depAirportSelect.value = 'JED';
  arrAirportSelect.value = 'LHR';

  // تعبئة أذكار السفر
  TRAVEL_ADHKAR.forEach((d) => {
    const box = document.createElement('div');
    box.className = 'travel-dhikr-box';
    box.innerHTML = `
      <span class="travel-dhikr-title">${d.title}</span>
      <p class="travel-dhikr-text">${d.text}</p>
      <button type="button" class="small-btn">📋 نسخ الذكر</button>
    `;
    box.querySelector('button').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(`${d.title}:\n${d.text}\n— تطبيق كن مع اللَّه`);
        toast('تم نسخ الذكر 📋');
      } catch {
        toast('تعذّر النسخ');
      }
    });
    travelAdhkarGrid.appendChild(box);
  });

  // حساب مواقيت الصلاة في الطائرة بناءً على نقطة المنتصف ومسار الرحلة
  calcFlightBtn.addEventListener('click', async () => {
    const dep = AIRPORTS.find((a) => a.code === depAirportSelect.value);
    const arr = AIRPORTS.find((a) => a.code === arrAirportSelect.value);
    if (!dep || !arr) return;

    const flightCode = flightNumberInput.value.trim().toUpperCase();
    const midLat = (dep.lat + arr.lat) / 2;
    const midLng = (dep.lng + arr.lng) / 2;
    const hours = Number(flightHoursInput.value) || 4;

    flightResultsEl.innerHTML = '<p style="font-size:0.85rem;color:var(--text-muted)">جارٍ حساب مواقيت مسار الرحلة...</p>';

    try {
      const res = await fetch(`https://api.aladhan.com/v1/timings?latitude=${midLat}&longitude=${midLng}&method=3`);
      const json = await res.json();
      const t = json.data.timings;
      const names = [
        { k: 'Fajr', n: 'الفجر' },
        { k: 'Dhuhr', n: 'الظهر' },
        { k: 'Asr', n: 'العصر' },
        { k: 'Maghrib', n: 'المغرب' },
        { k: 'Isha', n: 'العشاء' }
      ];

      flightResultsEl.innerHTML = `
        <div class="flight-prayer-item" style="border-color:var(--accent)">
          <span>${flightCode ? `رحلة ${flightCode}` : `${dep.code} ➔ ${arr.code}`} (${hours} ساعات)</span>
          <span style="font-size:0.78rem;color:var(--text-muted)">توقيت منتصف المسار</span>
        </div>
      `;

      names.forEach((p) => {
        const row = document.createElement('div');
        row.className = 'flight-prayer-item';
        row.innerHTML = `<span>${p.n}</span><span class="flight-prayer-time">${t[p.k]}</span>`;
        flightResultsEl.appendChild(row);
      });
    } catch {
      toast('تعذّر حساب مواقيت الرحلة — تأكد من الإنترنت');
    }
  });

  // حساب المسافة بالمتر
  function haversineMeters(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
  }

  // حاسبة تلحق الصلاة؟
  checkCatchBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      toast('المتصفح لا يدعم تحديد الموقع');
      return;
    }
    catchResultEl.hidden = false;
    catchResultEl.className = 'catch-result-box';
    catchResultEl.textContent = 'جارٍ فحص موقعك والبحث عن أقرب مسجد...';

    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude: lat, longitude: lng } = pos.coords;
      try {
        const [prayerRes, osmRes] = await Promise.all([
          fetch(`https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lng}&method=4`),
          fetch('https://overpass-api.de/api/interpreter', {
            method: 'POST',
            body: `[out:json];node["amenity"="place_of_worship"]["religion"="muslim"](around:4000,${lat},${lng});out 5;`
          })
        ]);

        const prayerJson = await prayerRes.json();
        const osmJson = await osmRes.json();
        const timings = prayerJson.data.timings;
        const mosques = (osmJson.elements || []).map((el) => ({
          name: (el.tags && (el.tags['name:ar'] || el.tags.name)) || 'مسجد قريب',
          dist: haversineMeters(lat, lng, el.lat, el.lon),
          lat: el.lat,
          lng: el.lon
        })).sort((a, b) => a.dist - b.dist);

        // حساب أقرب صلاة قادمة + 15 دقيقة إقامة
        const now = new Date();
        const nowMin = now.getHours() * 60 + now.getMinutes();
        const order = [
          { k: 'Fajr', n: 'الفجر' },
          { k: 'Dhuhr', n: 'الظهر' },
          { k: 'Asr', n: 'العصر' },
          { k: 'Maghrib', n: 'المغرب' },
          { k: 'Isha', n: 'العشاء' }
        ];

        let target = null;
        for (const item of order) {
          const [h, m] = timings[item.k].split(':').map(Number);
          const adhanMin = h * 60 + m;
          const iqamahMin = adhanMin + 15;
          if (iqamahMin > nowMin) {
            target = { name: item.n, minsLeft: iqamahMin - nowMin };
            break;
          }
        }
        if (!target) target = { name: 'الفجر', minsLeft: 120 };

        if (mosques.length === 0) {
          catchResultEl.className = 'catch-result-box catch-warn';
          catchResultEl.innerHTML = `لم نجد مسجداً مسجلاً في محيط 4 كم. أقرب صلاة قادمة: <strong>${target.name}</strong> (متبقي للإقامة ~${target.minsLeft} دقيقة).`;
          return;
        }

        const nearest = mosques[0];
        const walkMins = Math.max(1, Math.round(nearest.dist / 75));
        const canCatch = walkMins <= target.minsLeft;

        catchResultEl.className = `catch-result-box ${canCatch ? 'catch-yes' : 'catch-warn'}`;
        catchResultEl.innerHTML = `
          <p><strong>${canCatch ? '✅ نعم، تلحق الصلاة بإذن اللَّه!' : '⚡ وقت المشي أطول من المتبقي للإقامة'}</strong></p>
          <p>أقرب مسجد: <strong>${nearest.name}</strong> (${nearest.dist} م — مشي ~${walkMins} دقيقة)</p>
          <p>الصلاة القادمة: <strong>${target.name}</strong> (متبقي على الإقامة ~${target.minsLeft} دقيقة)</p>
          <p style="margin-top:0.5rem"><a class="place-map-link" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&destination=${nearest.lat},${nearest.lng}">🗺️ اتجاهات المسجد</a></p>
        `;
      } catch {
        catchResultEl.textContent = 'تعذّر الفحص الآن — تأكد من الاتصال بالإنترنت.';
      }
    }, () => {
      catchResultEl.textContent = 'يرجى السماح بالوصول للموقع لحساب أقرب مسجد.';
    });
  });

  // أقرب المساجد والمطاعم الحلال (تُخفى المطاعم تلقائياً في الدول الإسلامية)
  findNearbyBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      toast('المتصفح لا يدعم تحديد الموقع');
      return;
    }
    nearbyPlacesList.innerHTML = '<p style="font-size:0.85rem;color:var(--text-muted)">جارٍ تحديد دولتك واستكشاف الأماكن القريبة...</p>';

    navigator.geolocation.getCurrentPosition(async (pos) => {
      const { latitude: lat, longitude: lng } = pos.coords;
      try {
        const geoRes = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
        const geoJson = await geoRes.json();
        const cc = ((geoJson.address && geoJson.address.country_code) || '').toUpperCase();
        const isMuslimCountry = MUSLIM_COUNTRY_CODES.has(cc);

        if (isMuslimCountry) {
          halalCountryNote.textContent = 'أنت في بلد إسلامي — تم إخفاء قائمة المطاعم الحلال تلقائياً، ونعرض لك أقرب المساجد حولك 🕌';
        } else {
          halalCountryNote.textContent = 'أنت خارج الدول الإسلامية — نعرض لك أقرب المساجد والمطاعم الحلال حولك 🌍';
        }

        const query = isMuslimCountry
          ? `[out:json];node["amenity"="place_of_worship"]["religion"="muslim"](around:4000,${lat},${lng});out 8;`
          : `[out:json];(node["amenity"="place_of_worship"]["religion"="muslim"](around:5000,${lat},${lng});node["diet:halal"="yes"](around:5000,${lat},${lng}););out 12;`;

        const osmRes = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: query });
        const osmJson = await osmRes.json();
        const items = (osmJson.elements || []).map((el) => {
          const isMosque = el.tags && el.tags.amenity === 'place_of_worship';
          return {
            icon: isMosque ? '🕌' : '🍽️',
            name: (el.tags && (el.tags['name:ar'] || el.tags.name)) || (isMosque ? 'مسجد' : 'مطعم حلال'),
            dist: haversineMeters(lat, lng, el.lat, el.lon),
            lat: el.lat,
            lng: el.lon
          };
        }).sort((a, b) => a.dist - b.dist);

        nearbyPlacesList.innerHTML = '';
        if (items.length === 0) {
          nearbyPlacesList.innerHTML = '<p style="font-size:0.85rem;color:var(--text-muted)">لم يتم العثور على نتائج مسجلة في هذا النطاق.</p>';
          return;
        }

        items.forEach((p) => {
          const row = document.createElement('div');
          row.className = 'place-item';
          row.innerHTML = `
            <div class="place-item-info">
              <span class="place-item-name">${p.icon} ${p.name}</span>
              <span class="place-item-dist">يبعد ${p.dist} متر</span>
            </div>
            <a class="place-map-link" target="_blank" rel="noopener noreferrer" href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}">خريطة</a>
          `;
          nearbyPlacesList.appendChild(row);
        });
      } catch {
        nearbyPlacesList.innerHTML = '<p style="font-size:0.85rem;color:var(--text-muted)">تعذّر جلب الأماكن القريبة الآن.</p>';
      }
    }, () => {
      nearbyPlacesList.innerHTML = '<p style="font-size:0.85rem;color:var(--text-muted)">يرجى السماح بالوصول للموقع.</p>';
    });
  });
})();
