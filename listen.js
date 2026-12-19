/* ================================================================
   قسم الاستماع — تنظيم Spotify الكامل كجزء أصيل من «كن مع الله»
   يدعم الوضع الليلي والنهاري واستوديو المظهر، ويجلب صور القراء الحقيقية
   من ويكيبيديا العربية تلقائياً مع حفظها مؤقتاً، مع مشغل مركزي واحد.
   ================================================================ */
(function () {
  const container = document.getElementById('view-listen');
  if (!container) return;

  const FAV_SURAHS_KEY = 'kon_sp_fav_surahs_v1';
  const FAV_RECITERS_KEY = 'kon_sp_fav_reciters_v1';
  const PLAYLISTS_KEY = 'kon_sp_playlists_v1';
  const PHOTOS_CACHE_KEY = 'kon_reciter_photos_v2';
  const LAST_KEY = 'kon_sp_last_v1';

  const FALLBACK_RECITERS = [
    { id: 'alafasy', name: 'مشاري راشد العفاسي', wiki: 'مشاري العفاسي', server: 'https://server8.mp3quran.net/afs/', country: 'الكويت', riwayah: 'حفص عن عاصم', bio: 'قارئ وإمام كويتي يتميز بصوت عذب وواضح.' },
    { id: 'sudais', name: 'عبد الرحمن السديس', wiki: 'عبد الرحمن السديس', server: 'https://server11.mp3quran.net/sds/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام وخطيب المسجد الحرام بمكة المكرمة.' },
    { id: 'maher', name: 'ماهر المعيقلي', wiki: 'ماهر المعيقلي', server: 'https://server12.mp3quran.net/maher/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام المسجد الحرام بمكة المكرمة بتلاوة هادئة خاشعة.' },
    { id: 'yasser', name: 'ياسر الدوسري', wiki: 'ياسر الدوسري', server: 'https://server11.mp3quran.net/yasser/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام المسجد الحرام بصوت مؤثر وخاشع.' },
    { id: 'husary', name: 'محمود خليل الحصري', wiki: 'محمود خليل الحصري', server: 'https://server13.mp3quran.net/husr/', country: 'مصر', riwayah: 'حفص عن عاصم', bio: 'شيخ عموم المقارئ المصرية وأحد أعلام التلاوة المتقنة.' },
    { id: 'minshawi', name: 'محمد صديق المنشاوي', wiki: 'محمد صديق المنشاوي', server: 'https://server10.mp3quran.net/minsh/', country: 'مصر', riwayah: 'حفص عن عاصم', bio: 'أحد أعظم قراء مدرسة التلاوة المصرية.' },
    { id: 'shuraim', name: 'سعود الشريم', wiki: 'سعود الشريم', server: 'https://server7.mp3quran.net/shur/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'قارئ متميز وإمام سابق للمسجد الحرام.' },
    { id: 'ghamdi', name: 'سعد الغامدي', wiki: 'سعد الغامدي', server: 'https://server7.mp3quran.net/s_gmd/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'قارئ سعودي معروف بتلاوته المتوازنة الصافية.' },
    { id: 'qatami', name: 'ناصر القطامي', wiki: 'ناصر القطامي', server: 'https://server6.mp3quran.net/qtm/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام وقارئ سعودي بتلاوات خاشعة مميزة.' },
    { id: 'ayyub', name: 'محمد أيوب', wiki: 'محمد أيوب', server: 'https://server8.mp3quran.net/ayyub/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام المسجد النبوي الشريف رحمه الله.' },
    { id: 'basit', name: 'عبد الباسط عبد الصمد', wiki: 'عبد الباسط عبد الصمد', server: 'https://server7.mp3quran.net/basit/', country: 'مصر', riwayah: 'حفص عن عاصم', bio: 'صوت السماء وأيقونة التلاوة الخالدة.' },
    { id: 'jaber', name: 'علي جابر', wiki: 'علي عبد الله جابر', server: 'https://server11.mp3quran.net/a_jbr/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام المسجد الحرام رحمه الله بصوته النقي.' },
    { id: 'ajamy', name: 'أحمد بن علي العجمي', wiki: 'أحمد العجمي', server: 'https://server10.mp3quran.net/ajm/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'قارئ سعودي معروف بصوته الجهوري العذب.' },
    { id: 'hudaifi', name: 'علي الحذيفي', wiki: 'علي الحذيفي', server: 'https://server9.mp3quran.net/hthfi/', country: 'السعودية', riwayah: 'حفص عن عاصم', bio: 'إمام وخطيب المسجد النبوي الشريف.' },
    { id: 'tablawi', name: 'محمد محمود الطبلاوي', wiki: 'محمد محمود الطبلاوي', server: 'https://server12.mp3quran.net/tblawi/', country: 'مصر', riwayah: 'حفص عن عاصم', bio: 'أحد أعلام مدرسة التلاوة المصرية الأصيلة.' },
    { id: 'banna', name: 'محمود علي البنا', wiki: 'محمود علي البنا', server: 'https://server8.mp3quran.net/bna/', country: 'مصر', riwayah: 'حفص عن عاصم', bio: 'قارئ مصري كبير بصوته الخاشع المتقن.' }
  ];

  const FALLBACK_SURAHS = [
    { number: 1, name: 'الفاتحة', numberOfAyahs: 7 }, { number: 2, name: 'البقرة', numberOfAyahs: 286 },
    { number: 3, name: 'آل عمران', numberOfAyahs: 200 }, { number: 18, name: 'الكهف', numberOfAyahs: 110 },
    { number: 19, name: 'مريم', numberOfAyahs: 98 }, { number: 36, name: 'يس', numberOfAyahs: 83 },
    { number: 55, name: 'الرحمن', numberOfAyahs: 78 }, { number: 56, name: 'الواقعة', numberOfAyahs: 96 },
    { number: 67, name: 'الملك', numberOfAyahs: 30 }, { number: 112, name: 'الإخلاص', numberOfAyahs: 4 },
    { number: 113, name: 'الفلق', numberOfAyahs: 5 }, { number: 114, name: 'الناس', numberOfAyahs: 6 }
  ];

  const RADIOS = [
    { id: 'r_cairo', name: 'إذاعة القرآن الكريم — القاهرة', url: 'https://stream.radiojar.com/8s5u5tpdtwzuv', country: 'مصر' },
    { id: 'r_makkah', name: 'إذاعة القرآن الكريم — مكة المكرمة', url: 'https://backup.qurango.net/radio/tarateel', country: 'السعودية' },
    { id: 'r_afasy', name: 'إذاعة مشاري العفاسي', url: 'https://backup.qurango.net/radio/mishary_alafasi', country: 'الكويت' },
    { id: 'r_maher', name: 'إذاعة ماهر المعيقلي', url: 'https://backup.qurango.net/radio/maher', country: 'السعودية' },
    { id: 'r_husary', name: 'إذاعة محمود خليل الحصري', url: 'https://backup.qurango.net/radio/mahmoud_khalil_alhussary', country: 'مصر' },
    { id: 'r_minsh', name: 'إذاعة محمد صديق المنشاوي', url: 'https://backup.qurango.net/radio/mohammed_siddiq_alminshawi', country: 'مصر' }
  ];

  const MIXES = [
    { id: 'mix_fajr', title: 'تلاوات الفجر', desc: 'سور قصيرة وخاشعة لبدء يومك', surahs: [36, 55, 67, 56], reciterId: 'yasser' },
    { id: 'mix_sleep', title: 'قبل النوم', desc: 'سكينة وهدوء للقلب قبل النوم', surahs: [67, 56, 18, 112, 113, 114], reciterId: 'maher' },
    { id: 'mix_jumua', title: 'سورة الكهف والجمعة', desc: 'أشهر تلاوات يوم الجمعة', surahs: [18, 19, 1], reciterId: 'alafasy' },
    { id: 'mix_haram', title: 'تلاوات الحرمين', desc: 'أجواء مكة والمدينة بصوت الأئمة', surahs: [1, 2, 3], reciterId: 'sudais' }
  ];

  const audio = new Audio();
  audio.preload = 'metadata';

  let reciters = [...FALLBACK_RECITERS];
  let surahs = [...FALLBACK_SURAHS];
  let photoCache = readJson(PHOTOS_CACHE_KEY, {});
  let activeView = 'home'; // 'home' | 'reciter' | 'radios' | 'library' | 'mix'
  let homeChip = 'all';
  let libFilter = 'all';
  let selectedReciter = reciters[0];
  let selectedMix = MIXES[0];
  let currentTrack = { type: 'surah', reciter: reciters[0], surah: surahs[0], url: '' };
  let isShuffle = false;
  let isRepeat = false;
  let speedIdx = 0;
  const SPEEDS = [1, 1.25, 1.5, 1.75, 2];
  let sleepTimer = null;

  function readJson(k, fb) { try { return JSON.parse(localStorage.getItem(k) || JSON.stringify(fb)); } catch { return fb; } }
  function writeJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  function toast(msg) {
    if (window.KonApp && typeof window.KonApp.showToast === 'function') window.KonApp.showToast(msg);
  }
  function fmt(s) {
    if (!isFinite(s) || s < 0) return '0:00';
    return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  }
  function pad3(n) { return String(n).padStart(3, '0'); }
  function getFavSurahs() { return readJson(FAV_SURAHS_KEY, []); }
  function getFavReciters() { return readJson(FAV_RECITERS_KEY, []); }
  function getPlaylists() { return readJson(PLAYLISTS_KEY, [{ id: 'pl_fav', name: 'تلاوات أحبها', items: [] }]); }
  function trackKey(recId, surahNum) { return `${recId}__${surahNum}`; }
  function isLiked() {
    if (currentTrack.type !== 'surah') return false;
    return getFavSurahs().includes(trackKey(currentTrack.reciter.id, currentTrack.surah.number));
  }

  function avatarHtml(reciter, shapeClass = 'round', fallbackChar = '') {
    const label = fallbackChar || (reciter && reciter.name ? reciter.name.trim()[0] : 'ق');
    const url = reciter ? photoCache[reciter.name] || photoCache[reciter.wiki] : '';
    const imgTag = url
      ? `<img src="${url}" alt="${reciter.name}" loading="lazy" referrerpolicy="no-referrer" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 20%;border-radius:inherit;" onerror="this.remove()" />`
      : '';
    return `<div class="kl-avatar ${shapeClass}" style="position:relative;overflow:hidden;display:grid;place-items:center;"><span>${label}</span>${imgTag}</div>`;
  }

  // جلب صور القراء الحقيقية بطلب واحد فقط من ويكيبيديا العربية (صفر أخطاء 404 في Console)
  async function loadReciterPhotos() {
    const targets = reciters.slice(0, 16).filter((r) => photoCache[r.name] === undefined);
    if (!targets.length) return;
    try {
      const titlesParam = targets.map((r) => r.wiki || r.name).join('|');
      const url = `https://ar.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(titlesParam)}&prop=pageimages&piprop=thumbnail&pithumbsize=320&redirects=1&format=json&origin=*`;
      const res = await fetch(url);
      if (!res.ok) return;
      const data = await res.json();
      const pages = (data && data.query && data.query.pages) ? Object.values(data.query.pages) : [];
      const byTitle = {};
      pages.forEach((p) => {
        if (p && p.title && p.thumbnail && p.thumbnail.source) {
          byTitle[p.title.trim()] = p.thumbnail.source;
        }
      });
      // دعم التحويلات (redirects)
      const redirects = (data && data.query && Array.isArray(data.query.redirects)) ? data.query.redirects : [];
      const redirectMap = {};
      redirects.forEach((rd) => { redirectMap[rd.from.trim()] = rd.to.trim(); });

      let updated = false;
      targets.forEach((r) => {
        const key = (r.wiki || r.name).trim();
        const resolved = redirectMap[key] || key;
        const src = byTitle[resolved] || byTitle[key] || '';
        photoCache[r.name] = src;
        if (src) updated = true;
      });
      writeJson(PHOTOS_CACHE_KEY, photoCache);
      if (updated) {
        renderSidebar();
        renderMain();
        syncPlayerUI();
      }
    } catch {}
  }

  // بناء الهيكل الأساسي داخل #view-listen + المشغل السفلي والكامل في body مرة واحدة
  container.innerHTML = `
    <div class="kl-shell">
      <header class="kl-topbar">
        <div class="kl-top-right">
          <button type="button" class="kl-home-btn" id="klAppHomeBtn">🏠 الرئيسية</button>
          <button type="button" class="kl-home-btn" id="klListenHomeBtn">استمع للقرآن</button>
        </div>
        <div class="kl-search-box">
          <span>🔍</span>
          <input type="search" id="klSearchInp" placeholder="ابحث عن قارئ أو سورة أو إذاعة..." />
        </div>
      </header>

      <aside class="kl-panel kl-sidebar">
        <div class="kl-lib-head">
          <h3>مكتبتك</h3>
          <button type="button" class="kl-plus-btn" id="klCreatePlBtn" title="قائمة جديدة">+</button>
        </div>
        <div class="kl-chips">
          <button type="button" class="kl-chip active" data-klfilt="all">الكل</button>
          <button type="button" class="kl-chip" data-klfilt="playlists">القوائم</button>
          <button type="button" class="kl-chip" data-klfilt="reciters">القراء</button>
        </div>
        <div class="kl-lib-list" id="klSidebarList"></div>
      </aside>

      <section class="kl-panel kl-main" id="klMain"></section>

      <aside class="kl-panel kl-npanel">
        <div style="font-size:0.84rem; font-weight:800; color:var(--text-muted);">يُشغَّل الآن</div>
        <div id="klNpArtWrap"></div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:0.5rem;">
          <div style="min-width:0;">
            <strong id="klNpTitle" style="display:block; font-size:1.05rem;">سورة الفاتحة</strong>
            <span id="klNpArtist" style="font-size:0.82rem; color:var(--text-muted);">اختر قارئاً للبدء</span>
          </div>
          <button type="button" class="kl-heart-btn" id="klNpHeart">♡</button>
        </div>
        <div class="kl-info-card">
          <h5>عن القارئ</h5>
          <p id="klNpBio">تلاوات صوتية نقية متواصلة أثناء تنقلك داخل تطبيق كن مع الله.</p>
        </div>
        <div class="kl-info-card">
          <h5>التالي في القائمة</h5>
          <p id="klNpNext">اضغط تشغيل على أي سورة لبدء المتابعة التلقائية.</p>
        </div>
      </aside>
    </div>
  `;

  // المشغل السفلي الثابت والمشغل الكامل (على مستوى body كي لا يتوقفا أبداً عند التنقل)
  let playerBar = document.getElementById('klPlayerBar');
  if (!playerBar) {
    playerBar = document.createElement('div');
    playerBar.id = 'klPlayerBar';
    playerBar.className = 'kl-player-bar';
    playerBar.hidden = true;
    playerBar.innerHTML = `
      <div class="kl-pl-info" id="klBarOpenFull">
        <div id="klBarArtWrap"></div>
        <div class="kl-pl-text">
          <strong id="klBarTitle">سورة الفاتحة</strong>
          <span id="klBarArtist">اختر قارئاً للبدء</span>
        </div>
        <button type="button" class="kl-heart-btn" id="klBarHeart">♡</button>
      </div>
      <div class="kl-pl-center">
        <div class="kl-pl-btns">
          <button type="button" class="kl-ctrl" id="klBarShuffle" title="عشوائي">⇄</button>
          <button type="button" class="kl-ctrl" id="klBarNext" title="التالية">⏮</button>
          <button type="button" class="kl-play-main" id="klBarPlay">▶</button>
          <button type="button" class="kl-ctrl" id="klBarPrev" title="السابقة">⏭</button>
          <button type="button" class="kl-ctrl" id="klBarRepeat" title="تكرار">↻</button>
        </div>
        <div class="kl-scrub">
          <span id="klBarCur">0:00</span>
          <input type="range" class="kl-range" id="klBarSeek" min="0" max="100" value="0" />
          <span id="klBarDur">0:00</span>
        </div>
      </div>
      <div class="kl-pl-right">
        <button type="button" class="kl-speed-pill" id="klBarSpeed">1x</button>
        <button type="button" class="kl-ctrl" id="klBarSleep" title="مؤقت النوم">🌙</button>
        <input type="range" class="kl-range" id="klBarVol" min="0" max="1" step="0.02" value="0.9" style="max-width:84px;" />
        <button type="button" class="kl-ctrl" id="klBarExpand" title="تكبير">⤢</button>
      </div>
    `;
    document.body.appendChild(playerBar);
  }

  let fullPlayer = document.getElementById('klFullPlayer');
  if (!fullPlayer) {
    fullPlayer = document.createElement('div');
    fullPlayer.id = 'klFullPlayer';
    fullPlayer.className = 'kl-full-player';
    fullPlayer.innerHTML = `
      <div class="kl-fp-top">
        <button type="button" class="kl-ctrl" id="klFpClose" style="font-size:1.5rem;">⌄</button>
        <span>يُشغَّل الآن</span>
        <button type="button" class="kl-ctrl" id="klFpSleep">🌙</button>
      </div>
      <div id="klFpArtWrap" style="display:flex; justify-content:center;"></div>
      <div class="kl-fp-meta">
        <div>
          <h2 id="klFpTitle">سورة الفاتحة</h2>
          <p id="klFpArtist">مشاري راشد العفاسي</p>
        </div>
        <button type="button" class="kl-heart-btn" id="klFpHeart" style="font-size:1.45rem;">♡</button>
      </div>
      <div class="kl-fp-controls">
        <div class="kl-scrub" style="max-width:none;">
          <span id="klFpCur">0:00</span>
          <input type="range" class="kl-range" id="klFpSeek" min="0" max="100" value="0" />
          <span id="klFpDur">0:00</span>
        </div>
        <div class="kl-fp-btns">
          <button type="button" class="kl-ctrl" id="klFpShuffle">⇄</button>
          <button type="button" class="kl-ctrl" id="klFpNext" style="font-size:1.4rem;">⏮</button>
          <button type="button" class="kl-fp-play" id="klFpPlay">▶</button>
          <button type="button" class="kl-ctrl" id="klFpPrev" style="font-size:1.4rem;">⏭</button>
          <button type="button" class="kl-ctrl" id="klFpRepeat">↻</button>
        </div>
        <div style="display:flex; justify-content:space-around; gap:0.5rem;">
          <button type="button" class="kl-speed-pill" id="klFpSpeed">السرعة: 1x</button>
          <a class="kl-outline-btn" id="klFpDownload" href="#" target="_blank" rel="noopener" style="text-decoration:none;">⬇ تحميل السورة</a>
        </div>
      </div>
    `;
    document.body.appendChild(fullPlayer);
  }

  function updateBarVisibility() {
    const inListen = !container.hidden;
    const hasActiveAudio = !audio.paused || Boolean(audio.src && audio.currentTime > 0);
    playerBar.hidden = !(inListen || hasActiveAudio);
  }
  const obs = new MutationObserver(updateBarVisibility);
  obs.observe(container, { attributes: true, attributeFilter: ['hidden'] });

  function toggleLike(reciter, surah) {
    const key = trackKey(reciter.id, surah.number);
    const list = getFavSurahs();
    const idx = list.indexOf(key);
    if (idx >= 0) { list.splice(idx, 1); toast('أُزيلت من المفضلة'); }
    else { list.unshift(key); toast('أُضيفت للمفضلة ♥'); }
    writeJson(FAV_SURAHS_KEY, list);
    syncPlayerUI();
    renderSidebar();
  }

  function playSurah(reciter, surah) {
    const base = reciter.server.endsWith('/') ? reciter.server : reciter.server + '/';
    const url = `${base}${pad3(surah.number)}.mp3`;
    currentTrack = { type: 'surah', reciter, surah, url };
    audio.src = url;
    audio.playbackRate = SPEEDS[speedIdx];
    audio.play().catch(() => toast('تعذر تشغيل التلاوة — تحقق من الاتصال'));
    writeJson(LAST_KEY, { reciterId: reciter.id, surahNum: surah.number });
    updateBarVisibility();
    syncMediaSession();
    syncPlayerUI();
    if (activeView === 'reciter' || activeView === 'mix') renderMain();
  }

  function playRadio(rad) {
    currentTrack = { type: 'radio', radio: rad, url: rad.url };
    audio.src = rad.url;
    audio.playbackRate = 1;
    audio.play().catch(() => toast('تعذر تشغيل الإذاعة الآن'));
    updateBarVisibility();
    syncMediaSession();
    syncPlayerUI();
  }

  function nextSurah() {
    if (currentTrack.type !== 'surah') return;
    const next = isShuffle
      ? surahs[Math.floor(Math.random() * surahs.length)]
      : surahs[(surahs.findIndex((s) => s.number === currentTrack.surah.number) + 1) % surahs.length];
    playSurah(currentTrack.reciter, next);
  }

  function prevSurah() {
    if (currentTrack.type !== 'surah') return;
    const idx = surahs.findIndex((s) => s.number === currentTrack.surah.number);
    playSurah(currentTrack.reciter, surahs[(idx - 1 + surahs.length) % surahs.length]);
  }

  function togglePlay() {
    if (!audio.src) { playSurah(reciters[0], surahs[0]); return; }
    if (audio.paused) audio.play().catch(() => toast('اختر سورة للتشغيل'));
    else audio.pause();
  }

  function syncMediaSession() {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: currentTrack.type === 'radio' ? currentTrack.radio.name : `سورة ${currentTrack.surah.name}`,
      artist: currentTrack.type === 'radio' ? 'بث مباشر' : currentTrack.reciter.name,
      album: 'كن مع الله'
    });
    navigator.mediaSession.setActionHandler('play', () => audio.play());
    navigator.mediaSession.setActionHandler('pause', () => audio.pause());
    navigator.mediaSession.setActionHandler('nexttrack', nextSurah);
    navigator.mediaSession.setActionHandler('previoustrack', prevSurah);
  }

  function syncPlayerUI() {
    const isRadio = currentTrack.type === 'radio';
    const title = isRadio ? currentTrack.radio.name : `سورة ${currentTrack.surah.name}`;
    const artist = isRadio ? `بث مباشر • ${currentTrack.radio.country || ''}` : currentTrack.reciter.name;
    const liked = isLiked();
    const icon = audio.paused ? '▶' : '⏸';

    ['klNpTitle', 'klBarTitle', 'klFpTitle'].forEach((id) => { const el = document.getElementById(id); if (el) el.textContent = title; });
    ['klNpArtist', 'klBarArtist', 'klFpArtist'].forEach((id) => { const el = document.getElementById(id); if (el) el.textContent = artist; });
    ['klBarPlay', 'klFpPlay'].forEach((id) => { const el = document.getElementById(id); if (el) el.textContent = icon; });
    ['klNpHeart', 'klBarHeart', 'klFpHeart'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) { el.textContent = liked ? '♥' : '♡'; el.classList.toggle('liked', liked); }
    });

    const artNode = isRadio
      ? '<div class="kl-avatar sq">📻</div>'
      : avatarHtml(currentTrack.reciter, 'sq', `﴿${currentTrack.surah.number}﴾`);
    const npArt = document.getElementById('klNpArtWrap'); if (npArt) npArt.innerHTML = artNode;
    const barArt = document.getElementById('klBarArtWrap'); if (barArt) barArt.innerHTML = isRadio ? '<div class="kl-avatar sq" style="width:48px;height:48px;">📻</div>' : avatarHtml(currentTrack.reciter, 'sq', `﴿${currentTrack.surah.number}﴾`).replace('style="position:relative;overflow:hidden;display:grid;place-items:center;"', 'style="position:relative;overflow:hidden;display:grid;place-items:center;width:48px;height:48px;"');
    const fpArt = document.getElementById('klFpArtWrap'); if (fpArt) fpArt.innerHTML = artNode.replace('class="kl-avatar sq"', 'class="kl-avatar sq kl-fp-art"');

    const bio = document.getElementById('klNpBio');
    if (bio) bio.textContent = isRadio ? 'بث قرآني مباشر على مدار الساعة.' : (currentTrack.reciter.bio || `${currentTrack.reciter.name} — ${currentTrack.reciter.riwayah || 'حفص عن عاصم'}`);
    const nxt = document.getElementById('klNpNext');
    if (nxt && !isRadio) {
      const idx = surahs.findIndex((s) => s.number === currentTrack.surah.number);
      const ns = surahs[(idx + 1) % surahs.length];
      nxt.textContent = `التالي: سورة ${ns.name} — ${currentTrack.reciter.name}`;
    }
    const dl = document.getElementById('klFpDownload');
    if (dl) { dl.href = isRadio ? '#' : currentTrack.url; dl.style.display = isRadio ? 'none' : 'inline-flex'; }
    document.getElementById('klBarShuffle').classList.toggle('active', isShuffle);
    document.getElementById('klFpShuffle').classList.toggle('active', isShuffle);
    document.getElementById('klBarRepeat').classList.toggle('active', isRepeat);
    document.getElementById('klFpRepeat').classList.toggle('active', isRepeat);
  }

  audio.addEventListener('play', () => { syncPlayerUI(); updateBarVisibility(); });
  audio.addEventListener('pause', syncPlayerUI);
  audio.addEventListener('ended', () => {
    if (currentTrack.type === 'radio') return;
    if (isRepeat) { audio.currentTime = 0; audio.play(); } else nextSurah();
  });
  audio.addEventListener('timeupdate', () => {
    if (!isFinite(audio.duration) || audio.duration <= 0) return;
    const pct = (audio.currentTime / audio.duration) * 100;
    document.getElementById('klBarSeek').value = pct;
    document.getElementById('klFpSeek').value = pct;
    document.getElementById('klBarCur').textContent = fmt(audio.currentTime);
    document.getElementById('klBarDur').textContent = fmt(audio.duration);
    document.getElementById('klFpCur').textContent = fmt(audio.currentTime);
    document.getElementById('klFpDur').textContent = fmt(audio.duration);
  });

  function renderSidebar() {
    const list = document.getElementById('klSidebarList');
    if (!list) return;
    const favRec = getFavReciters();
    let html = '';
    if (libFilter !== 'reciters') {
      html += `
        <button type="button" class="kl-lib-item" data-kllibrary="fav">
          <div class="kl-avatar sq" style="width:42px;height:42px;">♥</div>
          <div class="kl-lib-meta"><strong>التلاوات المفضلة</strong><span>${getFavSurahs().length} سورة محفوظة</span></div>
        </button>
      `;
      MIXES.forEach((m) => {
        html += `
          <button type="button" class="kl-lib-item" data-klmix="${m.id}">
            <div class="kl-avatar sq" style="width:42px;height:42px;">♪</div>
            <div class="kl-lib-meta"><strong>${m.title}</strong><span>${m.surahs.length} سور مختارة</span></div>
          </button>
        `;
      });
      getPlaylists().filter((p) => p.id !== 'pl_fav').forEach((p) => {
        html += `
          <button type="button" class="kl-lib-item">
            <div class="kl-avatar sq" style="width:42px;height:42px;">♫</div>
            <div class="kl-lib-meta"><strong>${p.name}</strong><span>قائمة شخصية</span></div>
          </button>
        `;
      });
    }
    if (libFilter !== 'playlists') {
      const ordered = reciters.filter((r) => favRec.includes(r.id)).concat(reciters.filter((r) => !favRec.includes(r.id))).slice(0, 14);
      ordered.forEach((r) => {
        html += `
          <button type="button" class="kl-lib-item ${activeView === 'reciter' && selectedReciter.id === r.id ? 'active' : ''}" data-klrec="${r.id}">
            ${avatarHtml(r, 'round').replace('style="position:relative;overflow:hidden;display:grid;place-items:center;"', 'style="position:relative;overflow:hidden;display:grid;place-items:center;width:42px;height:42px;"')}
            <div class="kl-lib-meta"><strong>${r.name}</strong><span>${r.riwayah || 'حفص عن عاصم'}</span></div>
          </button>
        `;
      });
    }
    list.innerHTML = html;
    list.querySelectorAll('[data-klrec]').forEach((b) => {
      b.onclick = () => {
        const r = reciters.find((x) => x.id === b.dataset.klrec);
        if (r) { selectedReciter = r; activeView = 'reciter'; renderMain(); renderSidebar(); }
      };
    });
    list.querySelectorAll('[data-klmix]').forEach((b) => {
      b.onclick = () => {
        selectedMix = MIXES.find((x) => x.id === b.dataset.klmix) || MIXES[0];
        activeView = 'mix';
        renderMain();
      };
    });
    list.querySelectorAll('[data-kllibrary]').forEach((b) => {
      b.onclick = () => { activeView = 'library'; renderMain(); };
    });
  }

  function renderMain() {
    const main = document.getElementById('klMain');
    if (!main) return;
    const q = (document.getElementById('klSearchInp').value || '').trim().toLowerCase();

    if (q) {
      const mRec = reciters.filter((r) => r.name.toLowerCase().includes(q) || (r.country || '').toLowerCase().includes(q));
      const mSur = surahs.filter((s) => s.name.includes(q) || String(s.number) === q);
      const mRad = RADIOS.filter((r) => r.name.toLowerCase().includes(q));
      main.innerHTML = `
        <h2 class="kl-greeting">نتائج البحث عن «${q}»</h2>
        ${mRec.length ? `<div><div class="kl-shelf-head"><h3>القراء (${mRec.length})</h3></div><div class="kl-shelf-row">${mRec.slice(0, 12).map((r) => `
          <button type="button" class="kl-card" data-klrec="${r.id}">
            <div class="kl-card-art-wrap">${avatarHtml(r, 'round')}<div class="kl-play-dot">▶</div></div>
            <strong>${r.name}</strong><span>${r.country || 'قارئ قرآن'}</span>
          </button>`).join('')}</div></div>` : ''}
        ${mSur.length ? `<div><div class="kl-shelf-head"><h3>السور (${mSur.length})</h3></div><div class="kl-track-table">${mSur.slice(0, 18).map((s) => `
          <div class="kl-track-row" data-klplays="${s.number}">
            <div class="kl-track-num">${s.number}</div>
            <div><div class="kl-track-title">سورة ${s.name}</div><div class="kl-track-sub">${selectedReciter.name}</div></div>
            <div class="kl-track-meta">${s.numberOfAyahs || ''} آية</div>
            <button type="button" class="kl-heart-btn">▶</button>
          </div>`).join('')}</div></div>` : ''}
        ${mRad.length ? `<div><div class="kl-shelf-head"><h3>الإذاعات</h3></div><div class="kl-shelf-row">${mRad.map((rad) => `
          <button type="button" class="kl-card" data-klrad="${rad.id}">
            <div class="kl-card-art-wrap"><div class="kl-avatar sq">📻</div><div class="kl-play-dot">▶</div></div>
            <strong>${rad.name}</strong><span>بث مباشر</span>
          </button>`).join('')}</div></div>` : ''}
        ${!mRec.length && !mSur.length && !mRad.length ? '<p style="color:var(--text-muted);">لا توجد نتائج مطابقة.</p>' : ''}
      `;
      bindMain(main);
      return;
    }

    if (activeView === 'reciter') {
      const r = selectedReciter;
      const isFol = getFavReciters().includes(r.id);
      main.innerHTML = `
        <div class="kl-artist-hero">
          ${avatarHtml(r, 'round')}
          <div class="kl-artist-info">
            <div class="kl-verified">✓ قارئ موثق • ${r.riwayah || 'حفص عن عاصم'}</div>
            <h2>${r.name}</h2>
            <p>${r.country || 'العالم الإسلامي'} • ${surahs.length} سورة متاحة للاستماع</p>
          </div>
        </div>
        <div class="kl-action-bar">
          <button type="button" class="kl-big-play" id="klArtPlayAll">▶</button>
          <button type="button" class="kl-outline-btn ${isFol ? 'active' : ''}" id="klArtFollow">${isFol ? 'تتابعه ✓' : 'متابعة'}</button>
          <button type="button" class="kl-outline-btn" id="klArtBack">← الرئيسية</button>
        </div>
        <div class="kl-track-table">
          <div class="kl-track-head"><div>#</div><div>السورة</div><div class="kl-track-meta">الآيات</div><div></div></div>
          ${surahs.map((s) => {
            const playing = currentTrack.type === 'surah' && currentTrack.reciter.id === r.id && currentTrack.surah.number === s.number;
            const liked = getFavSurahs().includes(trackKey(r.id, s.number));
            return `
              <div class="kl-track-row ${playing ? 'playing' : ''}" data-klplays="${s.number}">
                <div class="kl-track-num">${playing && !audio.paused ? 'ılı' : s.number}</div>
                <div><div class="kl-track-title">سورة ${s.name}</div><div class="kl-track-sub">${r.name}</div></div>
                <div class="kl-track-meta">${s.numberOfAyahs || ''} آية</div>
                <button type="button" class="kl-heart-btn ${liked ? 'liked' : ''}" data-kllikes="${s.number}">${liked ? '♥' : '♡'}</button>
              </div>`;
          }).join('')}
        </div>
      `;
      main.querySelector('#klArtPlayAll').onclick = () => playSurah(r, surahs[0]);
      main.querySelector('#klArtBack').onclick = () => { activeView = 'home'; renderMain(); };
      main.querySelector('#klArtFollow').onclick = () => {
        const list = getFavReciters();
        const i = list.indexOf(r.id);
        if (i >= 0) { list.splice(i, 1); toast('أُلغيت المتابعة'); }
        else { list.unshift(r.id); toast('تتابع القارئ الآن ✓'); }
        writeJson(FAV_RECITERS_KEY, list);
        renderMain();
        renderSidebar();
      };
      bindMain(main);
      return;
    }

    if (activeView === 'radios') {
      main.innerHTML = `
        <h2 class="kl-greeting">الإذاعات القرآنية المباشرة</h2>
        <div class="kl-shelf-row">
          ${RADIOS.map((rad) => `
            <button type="button" class="kl-card" data-klrad="${rad.id}">
              <div class="kl-card-art-wrap"><div class="kl-avatar sq">📻</div><div class="kl-play-dot">▶</div></div>
              <strong>${rad.name}</strong><span>بث مباشر 24/7 • ${rad.country}</span>
            </button>`).join('')}
        </div>
      `;
      bindMain(main);
      return;
    }

    if (activeView === 'mix') {
      const mix = selectedMix;
      const mixRec = reciters.find((x) => x.id === mix.reciterId) || reciters[0];
      const mixSurahs = mix.surahs.map((num) => surahs.find((s) => s.number === num)).filter(Boolean);
      main.innerHTML = `
        <div class="kl-artist-hero">
          <div class="kl-avatar sq" style="width:116px;height:116px;font-size:2.6rem;">♪</div>
          <div class="kl-artist-info">
            <div class="kl-verified">قائمة قرآنية مختارة</div>
            <h2>${mix.title}</h2>
            <p>${mix.desc} • بصوت ${mixRec.name}</p>
          </div>
        </div>
        <div class="kl-action-bar">
          <button type="button" class="kl-big-play" id="klMixPlayBtn">▶</button>
          <button type="button" class="kl-outline-btn" id="klMixBackBtn">← رجوع</button>
        </div>
        <div class="kl-track-table">
          ${mixSurahs.map((s) => `
            <div class="kl-track-row" data-klmixs="${s.number}">
              <div class="kl-track-num">${s.number}</div>
              <div><div class="kl-track-title">سورة ${s.name}</div><div class="kl-track-sub">${mixRec.name}</div></div>
              <div class="kl-track-meta">${s.numberOfAyahs || ''} آية</div>
              <button type="button" class="kl-heart-btn">▶</button>
            </div>`).join('')}
        </div>
      `;
      main.querySelector('#klMixPlayBtn').onclick = () => { if (mixSurahs[0]) playSurah(mixRec, mixSurahs[0]); };
      main.querySelector('#klMixBackBtn').onclick = () => { activeView = 'home'; renderMain(); };
      main.querySelectorAll('[data-klmixs]').forEach((row) => {
        row.onclick = () => {
          const s = surahs.find((x) => x.number === Number(row.dataset.klmixs));
          if (s) playSurah(mixRec, s);
        };
      });
      return;
    }

    if (activeView === 'library') {
      const favKeys = getFavSurahs();
      main.innerHTML = `
        <h2 class="kl-greeting">مفضلتك وقوائمك</h2>
        <div class="kl-shelf-row">
          ${MIXES.map((m) => `
            <button type="button" class="kl-card" data-klmix="${m.id}">
              <div class="kl-card-art-wrap"><div class="kl-avatar sq">♪</div><div class="kl-play-dot">▶</div></div>
              <strong>${m.title}</strong><span>${m.desc}</span>
            </button>`).join('')}
        </div>
        <div class="kl-shelf-head" style="margin-top:0.5rem;"><h3>التلاوات المفضلة (${favKeys.length})</h3></div>
        ${favKeys.length ? `<div class="kl-track-table">${favKeys.map((key) => {
          const [rid, snum] = key.split('__');
          const r = reciters.find((x) => x.id === rid) || reciters[0];
          const s = surahs.find((x) => x.number === Number(snum)) || surahs[0];
          return `
            <div class="kl-track-row" data-klfavplay="${key}">
              <div class="kl-track-num">♥</div>
              <div><div class="kl-track-title">سورة ${s.name}</div><div class="kl-track-sub">${r.name}</div></div>
              <div class="kl-track-meta">${s.numberOfAyahs || ''} آية</div>
              <button type="button" class="kl-heart-btn liked">▶</button>
            </div>`;
        }).join('')}</div>` : '<p style="color:var(--text-muted); margin:0;">لم تضف تلاوات للمفضلة بعد — اضغط القلب بجانب أي سورة.</p>'}
      `;
      bindMain(main);
      main.querySelectorAll('[data-klfavplay]').forEach((row) => {
        row.onclick = () => {
          const [rid, snum] = row.dataset.klfavplay.split('__');
          const r = reciters.find((x) => x.id === rid) || reciters[0];
          const s = surahs.find((x) => x.number === Number(snum)) || surahs[0];
          playSurah(r, s);
        };
      });
      return;
    }

    // الرئيسية (نفس تنظيم Spotify بالضبط بهوية كن مع الله)
    const hr = new Date().getHours();
    const greet = hr < 12 ? 'صباح الخير والسكينة' : (hr < 18 ? 'طاب يومك بذكر الله' : 'مساء الطمأنينة والقرآن');
    main.innerHTML = `
      <div class="kl-chips">
        <button type="button" class="kl-chip ${homeChip === 'all' ? 'active' : ''}" data-klhchip="all">الكل</button>
        <button type="button" class="kl-chip ${homeChip === 'reciters' ? 'active' : ''}" data-klhchip="reciters">القراء</button>
        <button type="button" class="kl-chip ${homeChip === 'radios' ? 'active' : ''}" data-klhchip="radios">الإذاعات</button>
      </div>
      <h2 class="kl-greeting">${greet}</h2>

      ${homeChip !== 'radios' ? `
        <div class="kl-quick-grid">
          ${reciters.slice(0, 8).map((r) => `
            <button type="button" class="kl-quick-tile" data-klrec="${r.id}">
              ${avatarHtml(r, 'sq')}
              <strong>${r.name}</strong>
              <div class="kl-play-dot">▶</div>
            </button>`).join('')}
        </div>

        <div>
          <div class="kl-shelf-head"><h3>قوائم قرآنية مختارة لك</h3></div>
          <div class="kl-shelf-row">
            ${MIXES.map((m) => `
              <button type="button" class="kl-card" data-klmix="${m.id}">
                <div class="kl-card-art-wrap"><div class="kl-avatar sq">♪</div><div class="kl-play-dot">▶</div></div>
                <strong>${m.title}</strong><span>${m.desc}</span>
              </button>`).join('')}
          </div>
        </div>

        <div>
          <div class="kl-shelf-head"><h3>أشهر القراء</h3></div>
          <div class="kl-shelf-row">
            ${reciters.slice(0, 16).map((r) => `
              <button type="button" class="kl-card" data-klrec="${r.id}">
                <div class="kl-card-art-wrap">${avatarHtml(r, 'round')}<div class="kl-play-dot">▶</div></div>
                <strong>${r.name}</strong><span>${r.country || 'قارئ قرآن'}</span>
              </button>`).join('')}
          </div>
        </div>
      ` : ''}

      ${homeChip !== 'reciters' ? `
        <div>
          <div class="kl-shelf-head"><h3>إذاعات مباشرة 24/7</h3></div>
          <div class="kl-shelf-row">
            ${RADIOS.map((rad) => `
              <button type="button" class="kl-card" data-klrad="${rad.id}">
                <div class="kl-card-art-wrap"><div class="kl-avatar sq">📻</div><div class="kl-play-dot">▶</div></div>
                <strong>${rad.name}</strong><span>بث مباشر • ${rad.country}</span>
              </button>`).join('')}
          </div>
        </div>
      ` : ''}
    `;
    main.querySelectorAll('[data-klhchip]').forEach((b) => {
      b.onclick = () => { homeChip = b.dataset.klhchip; renderMain(); };
    });
    bindMain(main);
  }

  function bindMain(root) {
    root.querySelectorAll('[data-klrec]').forEach((el) => {
      el.onclick = () => {
        const r = reciters.find((x) => x.id === el.dataset.klrec);
        if (r) { selectedReciter = r; activeView = 'reciter'; renderMain(); renderSidebar(); }
      };
    });
    root.querySelectorAll('[data-klrad]').forEach((el) => {
      el.onclick = () => {
        const rad = RADIOS.find((x) => x.id === el.dataset.klrad);
        if (rad) playRadio(rad);
      };
    });
    root.querySelectorAll('[data-klmix]').forEach((el) => {
      el.onclick = () => {
        selectedMix = MIXES.find((x) => x.id === el.dataset.klmix) || MIXES[0];
        activeView = 'mix';
        renderMain();
      };
    });
    root.querySelectorAll('[data-klplays]').forEach((row) => {
      row.onclick = (e) => {
        if (e.target.closest('[data-kllikes]')) return;
        const s = surahs.find((x) => x.number === Number(row.dataset.klplays));
        if (s) playSurah(selectedReciter, s);
      };
    });
    root.querySelectorAll('[data-kllikes]').forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const s = surahs.find((x) => x.number === Number(btn.dataset.kllikes));
        if (s) { toggleLike(selectedReciter, s); renderMain(); }
      };
    });
  }

  // أزرار التنقل العلوية داخل القسم
  document.getElementById('klAppHomeBtn').onclick = () => {
    if (window.KonApp && typeof window.KonApp.switchView === 'function') window.KonApp.switchView('home');
  };
  document.getElementById('klListenHomeBtn').onclick = () => {
    document.getElementById('klSearchInp').value = '';
    activeView = 'home';
    renderMain();
  };
  document.getElementById('klSearchInp').oninput = () => renderMain();
  container.querySelectorAll('[data-klfilt]').forEach((b) => {
    b.onclick = () => {
      container.querySelectorAll('[data-klfilt]').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      libFilter = b.dataset.klfilt;
      renderSidebar();
    };
  });
  document.getElementById('klCreatePlBtn').onclick = () => {
    const name = prompt('اسم قائمة التشغيل الجديدة:');
    if (!name || !name.trim()) return;
    const pls = getPlaylists();
    pls.push({ id: 'pl_' + Date.now(), name: name.trim(), items: [] });
    writeJson(PLAYLISTS_KEY, pls);
    renderSidebar();
    toast('تم إنشاء القائمة ✓');
  };

  // ربط أزرار المشغل السفلي والكامل
  document.getElementById('klBarPlay').onclick = (e) => { e.stopPropagation(); togglePlay(); };
  document.getElementById('klFpPlay').onclick = togglePlay;
  document.getElementById('klBarNext').onclick = nextSurah;
  document.getElementById('klFpNext').onclick = nextSurah;
  document.getElementById('klBarPrev').onclick = prevSurah;
  document.getElementById('klFpPrev').onclick = prevSurah;
  ['klBarShuffle', 'klFpShuffle'].forEach((id) => {
    document.getElementById(id).onclick = () => { isShuffle = !isShuffle; syncPlayerUI(); toast(isShuffle ? 'التشغيل العشوائي مفعّل' : 'التشغيل العشوائي متوقف'); };
  });
  ['klBarRepeat', 'klFpRepeat'].forEach((id) => {
    document.getElementById(id).onclick = () => { isRepeat = !isRepeat; syncPlayerUI(); toast(isRepeat ? 'التكرار مفعّل' : 'التكرار متوقف'); };
  });
  ['klNpHeart', 'klBarHeart', 'klFpHeart'].forEach((id) => {
    document.getElementById(id).onclick = (e) => {
      e.stopPropagation();
      if (currentTrack.type === 'surah') toggleLike(currentTrack.reciter, currentTrack.surah);
    };
  });
  ['klBarSeek', 'klFpSeek'].forEach((id) => {
    document.getElementById(id).oninput = (e) => {
      if (isFinite(audio.duration) && audio.duration > 0) audio.currentTime = (Number(e.target.value) / 100) * audio.duration;
    };
  });
  document.getElementById('klBarVol').oninput = (e) => { audio.volume = Number(e.target.value); };
  function cycleSpeed() {
    speedIdx = (speedIdx + 1) % SPEEDS.length;
    audio.playbackRate = SPEEDS[speedIdx];
    document.getElementById('klBarSpeed').textContent = SPEEDS[speedIdx] + 'x';
    document.getElementById('klFpSpeed').textContent = 'السرعة: ' + SPEEDS[speedIdx] + 'x';
  }
  document.getElementById('klBarSpeed').onclick = cycleSpeed;
  document.getElementById('klFpSpeed').onclick = cycleSpeed;
  function toggleSleep() {
    if (sleepTimer) { clearTimeout(sleepTimer); sleepTimer = null; toast('تم إلغاء مؤقت النوم'); }
    else { sleepTimer = setTimeout(() => { audio.pause(); sleepTimer = null; toast('انتهى مؤقت النوم 🌙'); }, 30 * 60 * 1000); toast('مؤقت النوم: يتوقف بعد 30 دقيقة 🌙'); }
  }
  document.getElementById('klBarSleep').onclick = toggleSleep;
  document.getElementById('klFpSleep').onclick = toggleSleep;
  document.getElementById('klBarOpenFull').onclick = () => fullPlayer.classList.add('open');
  document.getElementById('klBarExpand').onclick = () => fullPlayer.classList.add('open');
  document.getElementById('klFpClose').onclick = () => fullPlayer.classList.remove('open');

  // واجهة الشريط السفلي في app.js
  window.KonListen = {
    setPanel(panelKey) {
      if (panelKey === 'reciters') activeView = 'home';
      else if (panelKey === 'radios') activeView = 'radios';
      else if (panelKey === 'library' || panelKey === 'favorites') activeView = 'library';
      else activeView = 'home';
      document.getElementById('klSearchInp').value = '';
      renderMain();
      renderSidebar();
    }
  };

  async function hydrateData() {
    try {
      const sr = await fetch('https://api.alquran.cloud/v1/surah');
      const sj = await sr.json();
      if (sj.code === 200 && Array.isArray(sj.data) && sj.data.length === 114) {
        surahs = sj.data.map((s) => ({ number: s.number, name: s.name.replace(/^سُورَةُ\s*/, ''), numberOfAyahs: s.numberOfAyahs }));
      }
    } catch {}
    try {
      const rr = await fetch('https://mp3quran.net/api/v3/reciters?language=ar');
      const rj = await rr.json();
      if (rj && Array.isArray(rj.reciters) && rj.reciters.length > 20) {
        const seen = new Set(FALLBACK_RECITERS.map((x) => x.name));
        const extras = [];
        rj.reciters.forEach((rec) => {
          const m = rec.moshaf && rec.moshaf[0];
          if (m && m.server && !seen.has(rec.name)) {
            extras.push({
              id: 'mp3_' + rec.id,
              name: rec.name,
              wiki: rec.name,
              server: m.server,
              country: '',
              riwayah: m.name || 'حفص عن عاصم',
              bio: `${rec.name} — ${m.name || 'تلاوة مرتلة'}`
            });
          }
        });
        reciters = FALLBACK_RECITERS.concat(extras);
      }
    } catch {}
    renderSidebar();
    renderMain();
    syncPlayerUI();
    loadReciterPhotos();
  }

  renderSidebar();
  renderMain();
  syncPlayerUI();
  updateBarVisibility();
  hydrateData();
})();