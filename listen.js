/* قسم الاستماع للقرآن الكريم — ملف مستقل (listen.js) */
(function () {
  const container = document.getElementById('view-listen');
  if (!container) return;

  const SURAHS_CACHE_KEY = 'kon_quran_surahs_v1';
  const MP3QURAN_CACHE_KEY = 'kon_mp3quran_reciters_v4';
  const FALLBACK_RECITERS = [
    { id: 'server8.mp3quran.net/afs/', name: 'مشاري راشد العفاسي — حفص عن عاصم', server: 'https://server8.mp3quran.net/afs/', surahList: '' },
    { id: 'server13.mp3quran.net/husr/', name: 'محمود خليل الحصري — حفص عن عاصم', server: 'https://server13.mp3quran.net/husr/', surahList: '' },
    { id: 'server10.mp3quran.net/minsh/', name: 'محمد صديق المنشاوي — حفص عن عاصم', server: 'https://server10.mp3quran.net/minsh/', surahList: '' },
    { id: 'server7.mp3quran.net/basit/', name: 'عبد الباسط عبد الصمد — حفص عن عاصم', server: 'https://server7.mp3quran.net/basit/', surahList: '' },
    { id: 'server11.mp3quran.net/sds/', name: 'عبد الرحمن السديس — حفص عن عاصم', server: 'https://server11.mp3quran.net/sds/', surahList: '' },
    { id: 'server12.mp3quran.net/maher/', name: 'ماهر المعيقلي — حفص عن عاصم', server: 'https://server12.mp3quran.net/maher/', surahList: '' },
    { id: 'server11.mp3quran.net/yasser/', name: 'ياسر الدوسري — حفص عن عاصم', server: 'https://server11.mp3quran.net/yasser/', surahList: '' },
    { id: 'server6.mp3quran.net/qtm/', name: 'ناصر القطامي — حفص عن عاصم', server: 'https://server6.mp3quran.net/qtm/', surahList: '' },
    { id: 'server7.mp3quran.net/shur/', name: 'سعود الشريم — حفص عن عاصم', server: 'https://server7.mp3quran.net/shur/', surahList: '' },
    { id: 'server10.mp3quran.net/ajm/', name: 'أحمد بن علي العجمي — حفص عن عاصم', server: 'https://server10.mp3quran.net/ajm/', surahList: '' }
  ];

  let surahs = [];
  let reciters = [...FALLBACK_RECITERS];
  let filteredReciters = [...FALLBACK_RECITERS];
  let currentSurah = 1;
  let currentReciterIndex = 0;
  let isLooping = false;
  let autoNext = true;
  let sleepTimerId = null;

  function toast(msg) {
    if (window.KonApp && typeof window.KonApp.showToast === 'function') {
      window.KonApp.showToast(msg);
    }
  }

  container.innerHTML = `
    <div class="listen-header">
      <div>
        <h2>🎧 الاستماع للقرآن الكريم</h2>
        <p>استمع لتلاوات عطرة كاملة لجميع سور القرآن الكريم بأصوات مئات القراء والروايات</p>
        <span id="listenCountBadge" class="listen-count-badge">🎙️ جاري تحميل قائمة القراء...</span>
      </div>
      <button type="button" class="back-home-btn" id="listenBackHomeBtn">🏠 العودة للرئيسية</button>
    </div>

    <div class="listen-card">
      <div class="listen-controls-grid">
        <div class="listen-field">
          <label for="listenSurahSelect">اختر السورة (114 سورة)</label>
          <select id="listenSurahSelect" class="listen-select"></select>
        </div>
        <div class="listen-field">
          <label for="listenReciterSearch">بحث سريع عن قارئ أو رواية</label>
          <input id="listenReciterSearch" type="text" placeholder="مثال: العفاسي، الحصري، ورش..." class="listen-input" />
        </div>
        <div class="listen-field">
          <label for="listenReciterSelect">القارئ والرواية</label>
          <select id="listenReciterSelect" class="listen-select"></select>
        </div>
        <div class="listen-field">
          <label for="listenSleepSelect">مؤقت النوم</label>
          <select id="listenSleepSelect" class="listen-select">
            <option value="0">بدون مؤقت</option>
            <option value="10">إيقاف بعد 10 دقائق</option>
            <option value="20">إيقاف بعد 20 دقيقة</option>
            <option value="30">إيقاف بعد 30 دقيقة</option>
            <option value="60">إيقاف بعد ساعة</option>
          </select>
        </div>
      </div>
    </div>

    <div class="listen-player-box">
      <h3 id="listenNowSurah" class="listen-now-surah">سورة الفاتحة</h3>
      <p id="listenNowReciter" class="listen-now-reciter">مشاري راشد العفاسي — حفص عن عاصم</p>

      <audio id="listenAudioPlayer" class="listen-audio-native" controls preload="none"></audio>

      <div class="listen-actions-row">
        <button type="button" id="listenPrevSurahBtn" class="listen-btn">⏮️ السورة السابقة</button>
        <button type="button" id="listenPlayToggleBtn" class="listen-btn listen-btn-primary">▶️ تشغيل السورة</button>
        <button type="button" id="listenNextSurahBtn" class="listen-btn">⏭️ السورة التالية</button>
        <button type="button" id="listenLoopSurahBtn" class="listen-btn">🔁 تكرار السورة: متوقف</button>
        <button type="button" id="listenAutoNextBtn" class="listen-btn active">⏩ تشغيل متواصل: مفعّل</button>
      </div>
    </div>
  `;

  const audioEl = document.getElementById('listenAudioPlayer');

  document.getElementById('listenBackHomeBtn').addEventListener('click', () => {
    if (window.KonApp && window.KonApp.switchView) window.KonApp.switchView('home');
  });

  function normalizeServer(url) {
    if (!url) return '';
    return url.endsWith('/') ? url : `${url}/`;
  }

  function getSurahAudioUrl(reciter, surahNum) {
    if (reciter.type === 'radio') {
      return reciter.url;
    }
    if (reciter.type === 'template') {
      const sPad = String(surahNum).padStart(3, '0');
      const aPad = '001';
      return reciter.template
        .replace(/\{surah:03d\}/g, sPad)
        .replace(/\{surah\}/g, String(Number(surahNum)))
        .replace(/\{ayah:03d\}/g, aPad)
        .replace(/\{ayah\}/g, '1');
    }
    if (reciter.type === 'islamic') {
      return `https://cdn.islamic.network/quran/audio-surah/128/${reciter.identifier}/${Number(surahNum)}.mp3`;
    }
    if (reciter.type === 'quranicaudio') {
      const padded = String(surahNum).padStart(3, '0');
      const rel = reciter.relativePath.endsWith('/') ? reciter.relativePath : `${reciter.relativePath}/`;
      return `https://download.quranicaudio.com/quran/${rel}${padded}.mp3`;
    }
    const padded = String(surahNum).padStart(3, '0');
    return `${normalizeServer(reciter.server)}${padded}.mp3`;
  }

  function getCurrentSurahName() {
    const found = surahs.find((s) => Number(s.number) === Number(currentSurah));
    return found ? found.name : `سورة رقم ${currentSurah}`;
  }

  function loadAndPlay(autoStart = false) {
    const reciter = filteredReciters[currentReciterIndex] || reciters[0];
    if (!reciter) return;

    const url = getSurahAudioUrl(reciter, currentSurah);
    document.getElementById('listenNowSurah').textContent = getCurrentSurahName();
    document.getElementById('listenNowReciter').textContent = reciter.name;
    document.getElementById('listenSurahSelect').value = String(currentSurah);

    if (audioEl.src !== url) {
      audioEl.src = url;
    }

    if (autoStart) {
      audioEl.play().catch(() => {
        toast('اضغط على زر التشغيل في المشغل لبدء التلاوة');
      });
    }
  }

  audioEl.addEventListener('play', () => {
    document.getElementById('listenPlayToggleBtn').textContent = '⏸️ إيقاف مؤقت';
  });

  audioEl.addEventListener('pause', () => {
    document.getElementById('listenPlayToggleBtn').textContent = '▶️ تشغيل السورة';
  });

  audioEl.addEventListener('ended', () => {
    if (isLooping) {
      audioEl.currentTime = 0;
      audioEl.play().catch(() => {});
    } else if (autoNext && currentSurah < 114) {
      currentSurah += 1;
      loadAndPlay(true);
    }
  });

  document.getElementById('listenPlayToggleBtn').addEventListener('click', () => {
    if (!audioEl.src) {
      loadAndPlay(true);
    } else if (audioEl.paused) {
      audioEl.play().catch(() => {});
    } else {
      audioEl.pause();
    }
  });

  document.getElementById('listenPrevSurahBtn').addEventListener('click', () => {
    currentSurah = currentSurah > 1 ? currentSurah - 1 : 114;
    loadAndPlay(true);
  });

  document.getElementById('listenNextSurahBtn').addEventListener('click', () => {
    currentSurah = currentSurah < 114 ? currentSurah + 1 : 1;
    loadAndPlay(true);
  });

  document.getElementById('listenLoopSurahBtn').addEventListener('click', (e) => {
    isLooping = !isLooping;
    e.currentTarget.classList.toggle('active', isLooping);
    e.currentTarget.textContent = isLooping ? '🔁 تكرار السورة: مفعّل' : '🔁 تكرار السورة: متوقف';
  });

  document.getElementById('listenAutoNextBtn').addEventListener('click', (e) => {
    autoNext = !autoNext;
    e.currentTarget.classList.toggle('active', autoNext);
    e.currentTarget.textContent = autoNext ? '⏩ تشغيل متواصل: مفعّل' : '⏩ تشغيل متواصل: متوقف';
  });

  document.getElementById('listenSleepSelect').addEventListener('change', (e) => {
    if (sleepTimerId) clearTimeout(sleepTimerId);
    const mins = Number(e.target.value) || 0;
    if (mins > 0) {
      sleepTimerId = setTimeout(() => {
        audioEl.pause();
        toast('تم إيقاف التلاوة تلقائياً حسب مؤقت النوم 🌙');
      }, mins * 60000);
      toast(`تم ضبط مؤقت النوم على ${mins} دقيقة ⏱️`);
    }
  });

  document.getElementById('listenSurahSelect').addEventListener('change', (e) => {
    currentSurah = Number(e.target.value) || 1;
    loadAndPlay(!audioEl.paused);
  });

  function renderReciterOptions(list) {
    const sel = document.getElementById('listenReciterSelect');
    filteredReciters = list.length ? list : reciters;
    sel.innerHTML = filteredReciters
      .map((r, idx) => `<option value="${idx}">${r.name}</option>`)
      .join('');
    currentReciterIndex = 0;
  }

  document.getElementById('listenReciterSearch').addEventListener('input', (e) => {
    const q = e.target.value.trim();
    if (!q) {
      renderReciterOptions(reciters);
    } else {
      const matches = reciters.filter((r) => r.name.includes(q));
      renderReciterOptions(matches);
    }
  });

  document.getElementById('listenReciterSelect').addEventListener('change', (e) => {
    currentReciterIndex = Number(e.target.value) || 0;
    loadAndPlay(!audioEl.paused);
  });

  async function loadSurahs() {
    try {
      const cached = localStorage.getItem(SURAHS_CACHE_KEY);
      if (cached) {
        surahs = JSON.parse(cached);
      } else {
        const res = await fetch('https://api.alquran.cloud/v1/surah');
        const json = await res.json();
        if (json.code === 200) {
          surahs = json.data;
          localStorage.setItem(SURAHS_CACHE_KEY, JSON.stringify(surahs));
        }
      }
      document.getElementById('listenSurahSelect').innerHTML = surahs
        .map((s) => `<option value="${s.number}">${s.number}. ${s.name} (${s.numberOfAyahs} آية)</option>`)
        .join('');
    } catch {
      // احتياطي
    }
  }

  async function loadMassiveReciters() {
    renderReciterOptions(reciters);
    try {
      const cached = localStorage.getItem(MP3QURAN_CACHE_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 50) {
          reciters = parsed;
          renderReciterOptions(reciters);
          document.getElementById('listenCountBadge').textContent = `🎙️ متاح الآن: ${reciters.length} قارئ ورواية`;
          loadAndPlay(false);
          return;
        }
      }

      // جلب كافة القراء والروايات والإذاعات من 5 مصادر مفتوحة CORS للوصول لأكثر من 1000 قارئ ومصدر صوتي
      const [arRes, radiosRes, risanRes, cdnRes, alqRes] = await Promise.allSettled([
        fetch('https://www.mp3quran.net/api/v3/reciters?language=ar').then((r) => r.json()),
        fetch('https://www.mp3quran.net/api/v3/radios?language=ar').then((r) => r.json()),
        fetch('https://quran-json.risanb.com/audio/reciters.json').then((r) => r.json()),
        fetch('https://raw.githubusercontent.com/islamic-network/cdn/master/info/cdn_surah_audio.json').then((r) => r.json()),
        fetch('https://api.alquran.cloud/v1/edition?format=audio').then((r) => r.json())
      ]);

      const map = new Map();
      FALLBACK_RECITERS.forEach((r) => map.set(r.server, r));

      const addFromResponse = (json) => {
        if (!json || !Array.isArray(json.reciters)) return;
        json.reciters.forEach((rec) => {
          if (!Array.isArray(rec.moshaf)) return;
          rec.moshaf.forEach((m) => {
            if (!m.server) return;
            const srv = normalizeServer(m.server);
            if (!map.has(srv)) {
              map.set(srv, {
                id: srv,
                name: `${rec.name} — ${m.name || 'حفص عن عاصم'}`,
                server: srv,
                surahList: m.surah_list || ''
              });
            }
          });
        });
      };

      if (arRes.status === 'fulfilled') addFromResponse(arRes.value);

      if (radiosRes.status === 'fulfilled' && radiosRes.value && Array.isArray(radiosRes.value.radios)) {
        radiosRes.value.radios.forEach((rad) => {
          if (!rad || !rad.url) return;
          const key = `radio:${rad.url}`;
          if (!map.has(key)) {
            map.set(key, {
              id: key,
              type: 'radio',
              url: rad.url,
              name: `📻 ${rad.name} (بث مباشر 24 ساعة)`
            });
          }
        });
      }

      if (risanRes.status === 'fulfilled' && risanRes.value) {
        const list = Array.isArray(risanRes.value) ? risanRes.value : Object.values(risanRes.value);
        list.forEach((item) => {
          if (!item) return;
          const tpl = item.url || item.template || item.urlTemplate || '';
          if (!tpl) return;
          const key = `tpl:${tpl}`;
          if (!map.has(key)) {
            const label = item.name || item.reciter || item.englishName || item.id || 'قارئ';
            const reading = item.reading ? ` — ${item.reading}` : '';
            map.set(key, {
              id: key,
              type: 'template',
              template: tpl,
              name: `${label}${reading}`
            });
          }
        });
      }

      if (cdnRes.status === 'fulfilled' && Array.isArray(cdnRes.value)) {
        cdnRes.value.forEach((item) => {
          if (!item || !item.identifier) return;
          const key = `islamic:${item.identifier}`;
          if (!map.has(key)) {
            map.set(key, {
              id: key,
              type: 'islamic',
              identifier: item.identifier,
              name: `${item.name || item.englishName || item.identifier} (تلاوة كاملة)`
            });
          }
        });
      }

      if (alqRes.status === 'fulfilled' && alqRes.value && Array.isArray(alqRes.value.data)) {
        alqRes.value.data.forEach((item) => {
          if (!item || !item.identifier) return;
          const key = `islamic:${item.identifier}`;
          if (!map.has(key)) {
            map.set(key, {
              id: key,
              type: 'islamic',
              identifier: item.identifier,
              name: `${item.name || item.englishName || item.identifier} (${item.language || 'ar'})`
            });
          }
        });
      }

      reciters = Array.from(map.values());
      try {
        localStorage.setItem(MP3QURAN_CACHE_KEY, JSON.stringify(reciters));
      } catch {
        // تجاهل امتلاء التخزين المحلي
      }
      renderReciterOptions(reciters);
      document.getElementById('listenCountBadge').textContent = `🎙️ متاح الآن: ${reciters.length} قارئ ورواية`;
      loadAndPlay(false);
    } catch {
      document.getElementById('listenCountBadge').textContent = `🎙️ متاح الآن: ${reciters.length} قارئ`;
      loadAndPlay(false);
    }
  }

  loadSurahs().then(() => loadMassiveReciters());
})();
