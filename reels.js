/* ================================================================
   قسم صانع الفيديوهات والريلز الدينية المجاني — reels.js
   يعمل بالكامل داخل المتصفح (HTML5 Canvas + MediaRecorder + Web Audio)
   بدون سيرفر، مجاني 100%، ويدعم التصدير كفيديو أو صورة عالية الدقة
   ================================================================ */
(function () {
  const container = document.getElementById('view-reels');
  if (!container) return;

  const FALLBACK_SURAHS = [
    { number: 1, name: 'سُورَةُ ٱلْفَاتِحَةِ', numberOfAyahs: 7 },
    { number: 2, name: 'سُورَةُ البَقَرَةِ', numberOfAyahs: 286 },
    { number: 18, name: 'سُورَةُ الكَهْفِ', numberOfAyahs: 110 },
    { number: 36, name: 'سُورَةُ يسٓ', numberOfAyahs: 83 },
    { number: 55, name: 'سُورَةُ الرَّحْمَٰن', numberOfAyahs: 78 },
    { number: 67, name: 'سُورَةُ المُلْكِ', numberOfAyahs: 30 },
    { number: 112, name: 'سُورَةُ الإِخْلَاصِ', numberOfAyahs: 4 },
    { number: 113, name: 'سُورَةُ الفَلَقِ', numberOfAyahs: 5 },
    { number: 114, name: 'سُورَةُ النَّاسِ', numberOfAyahs: 6 }
  ];

  const RECITERS = [
    { id: 'ar.alafasy', label: 'مشاري راشد العفاسي' },
    { id: 'ar.abdurrahmaansudais', label: 'عبد الرحمن السديس' },
    { id: 'ar.saoodshuraym', label: 'سعود الشريم' },
    { id: 'ar.mahermuaiqly', label: 'ماهر المعيقلي' },
    { id: 'ar.husary', label: 'محمود خليل الحصري' },
    { id: 'ar.minshawi', label: 'محمد صديق المنشاوي' },
    { id: 'ar.abdulbasitmurattal', label: 'عبد الباسط عبد الصمد' },
    { id: 'ar.yasseraldossari', label: 'ياسر الدوسري' },
    { id: 'none', label: '🔇 بدون صوت (صامت / مع ملفك)' }
  ];

  // خلفيات متدرجة مدمجة (آمنة 100% للتصدير بدون مشاكل CORS)
  const GRADIENT_PRESETS = [
    { id: 'night', label: 'ليل النجوم', colors: ['#070f21', '#0f2347', '#1a365d'], stars: true },
    { id: 'emerald', label: 'الزمرد الملكي', colors: ['#05211c', '#0d4438', '#155e4c'], stars: true },
    { id: 'dawn', label: 'سماء الفجر', colors: ['#141e30', '#35436e', '#9e6b5b'], stars: false },
    { id: 'gold', label: 'الذهب الهادئ', colors: ['#1b150b', '#3f2e12', '#6b4d1a'], stars: true },
    { id: 'ocean', label: 'محيط السكينة', colors: ['#041826', '#0c3552', '#175478'], stars: false },
    { id: 'obsidian', label: 'كحلي داكن', colors: ['#080d18', '#121d33', '#1f2e4d'], stars: true }
  ];

  // صور طبيعية وإسلامية مجانية من Unsplash (تُحمل بـ crossOrigin anonymous مع بديل تلقائي)
  const PHOTO_PRESETS = [
    { id: 'p_mosque1', label: 'مسجد ليلاً', url: 'https://images.unsplash.com/photo-1519817650390-64a93db51149?auto=format&fit=crop&w=1080&q=80' },
    { id: 'p_stars', label: 'مجرة وسماء', url: 'https://images.unsplash.com/photo-1419242902214-272b3f66ee7a?auto=format&fit=crop&w=1080&q=80' },
    { id: 'p_desert', label: 'صحراء ذهبية', url: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?auto=format&fit=crop&w=1080&q=80' }
  ];

  const RATIOS = {
    '9:16': { w: 720, h: 1280, label: '9:16 ريلز' },
    '1:1': { w: 1080, h: 1080, label: '1:1 بوست' },
    '16:9': { w: 1280, h: 720, label: '16:9 يوتيوب' }
  };

  let state = {
    mode: 'quran', // quran | custom
    surahs: FALLBACK_SURAHS,
    surahNumber: 1,
    fromAyah: 1,
    toAyah: 3,
    reciterId: 'ar.alafasy',
    ayahs: [], // [{ numberInSurah, text, translation, audioUrl }]
    activeAyahIdx: 0,
    customText: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    customSub: 'صباح الخير والبركة',
    customDurationSec: 8,
    showSub: true,
    subType: 'en', // en | tafsir
    ratio: '9:16',
    fontFamily: 'Amiri',
    fontSize: 52,
    textColor: '#ffffff',
    accentColor: '#e0b04b',
    darkness: 0.45,
    blur: 0,
    kenBurns: true,
    showWave: true,
    showWatermark: true,
    showSurahLabel: true,
    bgType: 'gradient', // gradient | photo | upload
    bgId: 'night',
    bgImage: null,
    customAudioUrl: null,
    isPlaying: false,
    isRecording: false
  };

  // عناصر النجوم المتحركة الخفيفة
  const stars = Array.from({ length: 55 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.8 + Math.random() * 2.1,
    speed: 0.15 + Math.random() * 0.45,
    phase: Math.random() * Math.PI * 2
  }));

  function buildUI() {
    container.innerHTML = `
      <div class="reels-wrap">
        <div class="reels-hero">
          <div>
            <h2>🎬 صانع الفيديوهات والريلز الدينية</h2>
            <p>صمّم فيديو تلاوة أو ذكر بجودة عالية وشاركه مباشرة على تيك توك وريلز ويوتيوب — مجاناً بالكامل من جهازك.</p>
          </div>
          <span class="reels-free-badge">✓ مجاني 100% بدون علامة مائية إجبارية</span>
        </div>

        <div class="reels-studio-grid">
          <!-- المعاينة -->
          <div class="reels-preview-card">
            <div class="reels-canvas-stage">
              <canvas id="reelsCanvas" width="720" height="1280"></canvas>
            </div>

            <div class="reels-playback-bar">
              <button type="button" id="reelsPlayBtn" class="reels-btn reels-btn-primary">▶️ معاينة مع الصوت</button>
              <button type="button" id="reelsRecordBtn" class="reels-btn reels-btn-record">⏺ إنشاء وتحميل الفيديو</button>
              <button type="button" id="reelsPngBtn" class="reels-btn">🖼️ تحميل كصورة</button>
            </div>

            <div class="reels-progress-wrap" id="reelsProgressWrap" hidden>
              <div class="reels-progress-bar" id="reelsProgressBar"></div>
            </div>
            <div class="reels-status" id="reelsStatus">جاهز للتصميم — اختر الآيات والخلفية ثم اضغط معاينة أو إنشاء الفيديو.</div>
          </div>

          <!-- لوحة التحكم -->
          <div class="reels-controls-card">
            <div class="reels-tabs" role="tablist">
              <button type="button" class="reels-tab-btn active" data-rtab="content">📖 المحتوى</button>
              <button type="button" class="reels-tab-btn" data-rtab="bg">🖼️ الخلفية</button>
              <button type="button" class="reels-tab-btn" data-rtab="style">🎨 الخط والتصميم</button>
              <button type="button" class="reels-tab-btn" data-rtab="audio">🎙️ الصوت</button>
            </div>

            <!-- 1. المحتوى -->
            <div class="reels-panel" id="rpanel-content">
              <div class="reels-mode-switch">
                <button type="button" class="reels-mode-btn active" data-rmode="quran">آيات قرآنية</button>
                <button type="button" class="reels-mode-btn" data-rmode="custom">دعاء / ذكر مخصص</button>
              </div>

              <div id="reelsQuranFields">
                <div class="reels-field">
                  <label for="reelsSurahSelect">السورة</label>
                  <select id="reelsSurahSelect" class="reels-select"></select>
                </div>
                <div class="reels-row-2" style="margin-top:0.65rem;">
                  <div class="reels-field">
                    <label for="reelsFromAyah">من آية</label>
                    <input type="number" id="reelsFromAyah" class="reels-input" min="1" value="1" />
                  </div>
                  <div class="reels-field">
                    <label for="reelsToAyah">إلى آية</label>
                    <input type="number" id="reelsToAyah" class="reels-input" min="1" value="3" />
                  </div>
                </div>
                <button type="button" id="reelsLoadAyahsBtn" class="reels-btn reels-btn-primary" style="width:100%; margin-top:0.65rem;">📥 جلب الآيات والتلاوة</button>

                <div class="reels-field" style="margin-top:0.75rem;">
                  <label>النص المختار</label>
                  <div id="reelsAyahPreviewBox" class="reels-ayah-preview">جاري التحميل...</div>
                </div>

                <label class="reels-check-row" style="margin-top:0.5rem;">
                  <input type="checkbox" id="reelsShowSubChk" checked />
                  <span>عرض نص مساعد أسفل الآية</span>
                </label>
                <div class="reels-field" style="margin-top:0.35rem;">
                  <select id="reelsSubType" class="reels-select">
                    <option value="en">الترجمة الإنجليزية (Sahih International)</option>
                    <option value="tafsir">التفسير الميسر</option>
                  </select>
                </div>
              </div>

              <div id="reelsCustomFields" hidden>
                <div class="reels-field">
                  <label for="reelsCustomText">اكتب الدعاء أو الذكر أو الحديث</label>
                  <textarea id="reelsCustomText" class="reels-textarea">${state.customText}</textarea>
                </div>
                <div class="reels-field">
                  <label for="reelsCustomSub">سطر فرعي اختياري (مثال: المصدر أو الفضل)</label>
                  <input type="text" id="reelsCustomSub" class="reels-input" value="${state.customSub}" />
                </div>
                <div class="reels-field">
                  <label for="reelsCustomDur">مدة الفيديو (ثانية) <span class="reels-val" id="reelsCustomDurVal">${state.customDurationSec} ث</span></label>
                  <input type="range" id="reelsCustomDur" class="reels-range" min="4" max="30" value="${state.customDurationSec}" />
                </div>
              </div>
            </div>

            <!-- 2. الخلفية -->
            <div class="reels-panel" id="rpanel-bg" hidden>
              <label class="reels-upload-label">
                <span>📤 ارفع صورة خلفية من جهازك</span>
                <input type="file" id="reelsBgUpload" accept="image/*" />
              </label>

              <div class="reels-field">
                <label>خلفيات متدرجة هادئة (تعمل بدون إنترنت)</label>
                <div class="reels-bg-grid" id="reelsGradGrid"></div>
              </div>

              <div class="reels-field">
                <label>صور جاهزة</label>
                <div class="reels-bg-grid" id="reelsPhotoGrid"></div>
              </div>

              <div class="reels-field">
                <label>تعتيم الخلفية لوضوح النص <span class="reels-val" id="reelsDarkVal">${Math.round(state.darkness * 100)}%</span></label>
                <input type="range" id="reelsDarkRange" class="reels-range" min="0" max="85" value="${Math.round(state.darkness * 100)}" />
              </div>

              <div class="reels-field">
                <label>درجة الضبابية (Blur) <span class="reels-val" id="reelsBlurVal">${state.blur}px</span></label>
                <input type="range" id="reelsBlurRange" class="reels-range" min="0" max="14" value="${state.blur}" />
              </div>

              <label class="reels-check-row">
                <input type="checkbox" id="reelsKenBurnsChk" checked />
                <span>حركة تقريب سينمائية هادئة</span>
              </label>
            </div>

            <!-- 3. الخط والتصميم -->
            <div class="reels-panel" id="rpanel-style" hidden>
              <div class="reels-field">
                <label>مقاس الفيديو</label>
                <div class="reels-row-3">
                  <button type="button" class="reels-ratio-btn active" data-ratio="9:16">9:16 ريلز</button>
                  <button type="button" class="reels-ratio-btn" data-ratio="1:1">1:1 بوست</button>
                  <button type="button" class="reels-ratio-btn" data-ratio="16:9">16:9 يوتيوب</button>
                </div>
              </div>

              <div class="reels-field">
                <label for="reelsFontSelect">نوع الخط</label>
                <select id="reelsFontSelect" class="reels-select">
                  <option value="Amiri">أميري (مصحفي كلاسيكي)</option>
                  <option value="Cairo">كايرو (عصري واضح)</option>
                  <option value="serif">خط عربي تقليدي</option>
                </select>
              </div>

              <div class="reels-field">
                <label>حجم الخط <span class="reels-val" id="reelsFontSizeVal">${state.fontSize}</span></label>
                <input type="range" id="reelsFontSizeRange" class="reels-range" min="28" max="86" value="${state.fontSize}" />
              </div>

              <div class="reels-field">
                <label>لون النص الأساسي</label>
                <div class="reels-color-row" id="reelsTextColors">
                  <button type="button" class="reels-color-swatch active" data-color="#ffffff" style="background:#ffffff;"></button>
                  <button type="button" class="reels-color-swatch" data-color="#fde68a" style="background:#fde68a;"></button>
                  <button type="button" class="reels-color-swatch" data-color="#e0b04b" style="background:#e0b04b;"></button>
                  <button type="button" class="reels-color-swatch" data-color="#bbf7d0" style="background:#bbf7d0;"></button>
                  <button type="button" class="reels-color-swatch" data-color="#bae6fd" style="background:#bae6fd;"></button>
                </div>
              </div>

              <label class="reels-check-row">
                <input type="checkbox" id="reelsShowSurahChk" checked />
                <span>إظهار اسم السورة ورقم الآية</span>
              </label>
              <label class="reels-check-row">
                <input type="checkbox" id="reelsShowWaveChk" checked />
                <span>إظهار موجة صوتية هادئة أسفل النص</span>
              </label>
              <label class="reels-check-row">
                <input type="checkbox" id="reelsWatermarkChk" checked />
                <span>إظهار توقيع «كن مع اللَّه | ترَ اللَّه معك»</span>
              </label>
            </div>

            <!-- 4. الصوت -->
            <div class="reels-panel" id="rpanel-audio" hidden>
              <div class="reels-field">
                <label for="reelsReciterSelect">اختر القارئ</label>
                <select id="reelsReciterSelect" class="reels-select">
                  ${RECITERS.map((r) => `<option value="${r.id}">${r.label}</option>`).join('')}
                </select>
              </div>

              <label class="reels-upload-label">
                <span>🎵 أو ارفع ملف صوتي (MP3) من جهازك</span>
                <input type="file" id="reelsAudioUpload" accept="audio/*" />
              </label>
              <div id="reelsCustomAudioName" class="reels-note" hidden></div>

              <div class="reels-note">
                💡 <strong>معلومة سريعة:</strong> عند الضغط على «إنشاء وتحميل الفيديو»، يُسجَّل الفيديو مع صوت القارئ مباشرة داخل المتصفح ويُحفَظ على جهازك بصيغة MP4 أو WebM حسب متصفحك. يُفضّل إبقاء الصفحة مفتوحة حتى ينتهي التسجيل.
              </div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  buildUI();

  const canvas = document.getElementById('reelsCanvas');
  const ctx = canvas.getContext('2d');
  const statusEl = document.getElementById('reelsStatus');
  const progressWrap = document.getElementById('reelsProgressWrap');
  const progressBar = document.getElementById('reelsProgressBar');

  let animReq = null;
  let audioEl = new Audio();
  audioEl.crossOrigin = 'anonymous';
  let audioCtx = null;
  let mediaDest = null;
  let audioSource = null;
  let analyser = null;
  let freqData = null;
  let recorder = null;
  let recordedChunks = [];
  let animStartTs = performance.now();

  function setStatus(msg) {
    statusEl.textContent = msg;
  }

  function populateSurahs() {
    const sel = document.getElementById('reelsSurahSelect');
    sel.innerHTML = state.surahs.map((s) => `<option value="${s.number}">${s.number}. ${s.name} (${s.numberOfAyahs} آية)</option>`).join('');
    sel.value = String(state.surahNumber);
  }

  async function initSurahs() {
    populateSurahs();
    try {
      const res = await fetch('https://api.alquran.cloud/v1/surah');
      const json = await res.json();
      if (json.code === 200 && Array.isArray(json.data)) {
        state.surahs = json.data;
        populateSurahs();
      }
    } catch {}
  }

  function renderBgPickers() {
    const gGrid = document.getElementById('reelsGradGrid');
    gGrid.innerHTML = GRADIENT_PRESETS.map((g) => `
      <button type="button" class="reels-bg-thumb ${state.bgType === 'gradient' && state.bgId === g.id ? 'active' : ''}" data-bgtype="gradient" data-bgid="${g.id}" style="background:linear-gradient(180deg, ${g.colors[0]}, ${g.colors[1]}, ${g.colors[2]});">
        <span class="reels-bg-label">${g.label}</span>
      </button>
    `).join('');

    const pGrid = document.getElementById('reelsPhotoGrid');
    pGrid.innerHTML = PHOTO_PRESETS.map((p) => `
      <button type="button" class="reels-bg-thumb ${state.bgType === 'photo' && state.bgId === p.id ? 'active' : ''}" data-bgtype="photo" data-bgid="${p.id}">
        <img src="${p.url}" alt="${p.label}" loading="lazy" />
        <span class="reels-bg-label">${p.label}</span>
      </button>
    `).join('');

    container.querySelectorAll('.reels-bg-thumb').forEach((btn) => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.reels-bg-thumb').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        state.bgType = btn.dataset.bgtype;
        state.bgId = btn.dataset.bgid;
        if (state.bgType === 'photo') {
          const preset = PHOTO_PRESETS.find((x) => x.id === state.bgId);
          if (preset) loadExternalBg(preset.url);
        } else {
          state.bgImage = null;
          drawFrame(performance.now());
        }
      });
    });
  }

  function loadExternalBg(url) {
    setStatus('جاري تحميل صورة الخلفية...');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      state.bgImage = img;
      setStatus('تم تحميل الخلفية بنجاح ✓');
      drawFrame(performance.now());
    };
    img.onerror = () => {
      state.bgType = 'gradient';
      state.bgId = 'night';
      state.bgImage = null;
      setStatus('تعذر تحميل الصورة الخارجية (CORS)، تم استخدام خلفية متدرجة بديلة.');
      drawFrame(performance.now());
    };
    img.src = url;
  }

  async function loadAyahs() {
    const surahNum = parseInt(document.getElementById('reelsSurahSelect').value, 10) || 1;
    const surahObj = state.surahs.find((s) => s.number === surahNum) || { number: surahNum, name: `سورة ${surahNum}`, numberOfAyahs: 286 };
    let from = Math.max(1, parseInt(document.getElementById('reelsFromAyah').value, 10) || 1);
    let to = Math.max(from, parseInt(document.getElementById('reelsToAyah').value, 10) || from);
    // حد أقصى 10 آيات في الفيديو الواحد للحفاظ على سرعة المعالجة وحجم الملف
    if (to - from > 9) to = from + 9;
    to = Math.min(to, surahObj.numberOfAyahs || to);
    from = Math.min(from, to);

    document.getElementById('reelsFromAyah').value = from;
    document.getElementById('reelsToAyah').value = to;
    state.surahNumber = surahNum;
    state.fromAyah = from;
    state.toAyah = to;

    const previewBox = document.getElementById('reelsAyahPreviewBox');
    previewBox.textContent = 'جاري جلب الآيات والتلاوة...';
    setStatus('جاري جلب الآيات الصوتية والنصية...');

    const reciterEdition = state.reciterId !== 'none' ? state.reciterId : 'ar.alafasy';
    const subEdition = state.subType === 'tafsir' ? 'ar.muyassar' : 'en.sahih';

    const list = [];
    try {
      for (let a = from; a <= to; a++) {
        const ref = `${surahNum}:${a}`;
        const [audRes, subRes] = await Promise.all([
          fetch(`https://api.alquran.cloud/v1/ayah/${ref}/${reciterEdition}`),
          fetch(`https://api.alquran.cloud/v1/ayah/${ref}/${subEdition}`).catch(() => null)
        ]);
        const audJson = await audRes.json();
        const subJson = subRes ? await subRes.json().catch(() => null) : null;
        if (audJson.code === 200 && audJson.data) {
          list.push({
            numberInSurah: audJson.data.numberInSurah,
            text: audJson.data.text,
            surahName: audJson.data.surah ? audJson.data.surah.name : surahObj.name,
            translation: subJson && subJson.code === 200 && subJson.data ? subJson.data.text : '',
            audioUrl: state.reciterId === 'none' ? null : (audJson.data.audio || (audJson.data.audioSecondary && audJson.data.audioSecondary[0]))
          });
        }
      }
      if (!list.length) throw new Error('empty');
      state.ayahs = list;
      state.activeAyahIdx = 0;
      previewBox.innerHTML = list.map((x) => `${x.text} ﴿${x.numberInSurah}﴾`).join(' ');
      setStatus(`تم تحميل ${list.length} آية بنجاح ✓ جاهز للمعاينة أو التسجيل.`);
      drawFrame(performance.now());
    } catch {
      previewBox.textContent = 'تعذر جلب الآيات حالياً — تأكد من الاتصال بالإنترنت وحاول مجدداً.';
      setStatus('حدث خطأ أثناء جلب الآيات.');
    }
  }

  function wrapLines(text, maxWidth, fontSpec) {
    ctx.font = fontSpec;
    const words = String(text || '').split(/\s+/).filter(Boolean);
    const lines = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawFrame(ts) {
    const W = canvas.width;
    const H = canvas.height;
    const elapsedSec = (ts - animStartTs) / 1000;

    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // 1. الخلفية
    if (state.bgImage) {
      const img = state.bgImage;
      const scaleCover = Math.max(W / img.width, H / img.height);
      const zoom = state.kenBurns ? 1 + 0.045 * Math.sin(elapsedSec * 0.25) + 0.045 : 1;
      const dw = img.width * scaleCover * zoom;
      const dh = img.height * scaleCover * zoom;
      if (state.blur > 0) ctx.filter = `blur(${state.blur}px)`;
      ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
      ctx.filter = 'none';
    } else {
      const preset = GRADIENT_PRESETS.find((g) => g.id === state.bgId) || GRADIENT_PRESETS[0];
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, preset.colors[0]);
      grad.addColorStop(0.55, preset.colors[1]);
      grad.addColorStop(1, preset.colors[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // نجوم متلألئة هادئة
      if (preset.stars) {
        stars.forEach((st) => {
          const alpha = 0.2 + 0.55 * (0.5 + 0.5 * Math.sin(elapsedSec * st.speed * 2 + st.phase));
          const sy = (st.y - elapsedSec * 0.004 * st.speed) % 1;
          const py = (sy < 0 ? sy + 1 : sy) * H;
          ctx.fillStyle = `rgba(255, 245, 210, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(st.x * W, py, st.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    }

    // طبقة التعتيم لوضوح القراءة
    ctx.fillStyle = `rgba(6, 12, 24, ${state.darkness})`;
    ctx.fillRect(0, 0, W, H);

    // إطار ذهبي رقيق أنيق
    const pad = Math.round(Math.min(W, H) * 0.055);
    ctx.strokeStyle = 'rgba(224, 176, 75, 0.35)';
    ctx.lineWidth = 2;
    drawRoundedRect(pad, pad, W - pad * 2, H - pad * 2, 22);
    ctx.stroke();

    // 2. المحتوى النصي
    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const maxTextWidth = W * 0.78;
    let mainText = '';
    let subText = '';
    let headerLabel = '';

    if (state.mode === 'quran') {
      const cur = state.ayahs[state.activeAyahIdx];
      if (cur) {
        mainText = `${cur.text} ﴿${cur.numberInSurah}﴾`;
        subText = state.showSub ? (cur.translation || '') : '';
        headerLabel = cur.surahName || '';
      } else {
        mainText = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ﴿1﴾';
        subText = state.showSub ? 'In the name of Allah, the Entirely Merciful, the Especially Merciful.' : '';
        headerLabel = 'سُورَةُ ٱلْفَاتِحَةِ';
      }
    } else {
      mainText = state.customText || '';
      subText = state.customSub || '';
      headerLabel = 'ذكر ودعاء';
    }

    // شارة السورة في الأعلى
    if (state.showSurahLabel && headerLabel) {
      ctx.font = `700 ${Math.round(Math.min(W, H) * 0.036)}px "Cairo", sans-serif`;
      ctx.fillStyle = state.accentColor;
      ctx.fillText(headerLabel, W / 2, pad + Math.round(H * 0.08));
    }

    // رسم النص الأساسي متمركزاً
    const baseSize = Math.round(state.fontSize * (W / 720));
    const mainFont = `${state.fontFamily === 'Cairo' ? '700' : '400'} ${baseSize}px "${state.fontFamily}", serif`;
    const mainLines = wrapLines(mainText, maxTextWidth, mainFont);
    const lineHeight = baseSize * 1.65;

    let subLines = [];
    const subSize = Math.max(18, Math.round(baseSize * 0.42));
    const subFont = `400 ${subSize}px "Cairo", sans-serif`;
    if (subText) {
      ctx.direction = state.subType === 'en' && state.mode === 'quran' ? 'ltr' : 'rtl';
      subLines = wrapLines(subText, maxTextWidth, subFont).slice(0, 4);
      ctx.direction = 'rtl';
    }

    const totalBlockH = mainLines.length * lineHeight + (subLines.length ? subLines.length * (subSize * 1.55) + 34 : 0);
    let yCursor = H / 2 - totalBlockH / 2 + lineHeight / 2;

    ctx.font = mainFont;
    ctx.fillStyle = state.textColor;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
    ctx.shadowBlur = 12;
    for (const line of mainLines) {
      ctx.fillText(line, W / 2, yCursor);
      yCursor += lineHeight;
    }
    ctx.shadowBlur = 0;

    if (subLines.length) {
      // فاصل ذهبي قصير
      const lineY = yCursor - lineHeight / 2 + 12;
      ctx.strokeStyle = state.accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 42, lineY);
      ctx.lineTo(W / 2 + 42, lineY);
      ctx.stroke();

      ctx.font = subFont;
      ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
      ctx.direction = state.subType === 'en' && state.mode === 'quran' ? 'ltr' : 'rtl';
      let sy = lineY + subSize * 1.35;
      for (const sLine of subLines) {
        ctx.fillText(sLine, W / 2, sy);
        sy += subSize * 1.55;
      }
      ctx.direction = 'rtl';
    }

    // 3. موجة صوتية هادئة
    if (state.showWave) {
      const barCount = 26;
      const barW = 6;
      const gap = 8;
      const totalWaveW = barCount * barW + (barCount - 1) * gap;
      const startX = (W - totalWaveW) / 2;
      const baseY = H - pad - Math.round(H * 0.11);

      if (analyser && freqData && (state.isPlaying || state.isRecording)) {
        analyser.getByteFrequencyData(freqData);
      }

      ctx.fillStyle = state.accentColor;
      for (let i = 0; i < barCount; i++) {
        let barH = 10;
        if (analyser && freqData && (state.isPlaying || state.isRecording)) {
          const val = freqData[i % freqData.length] || 0;
          barH = 6 + (val / 255) * 44;
        } else {
          barH = 8 + Math.abs(Math.sin(elapsedSec * 2.2 + i * 0.45)) * 18;
        }
        drawRoundedRect(startX + i * (barW + gap), baseY - barH / 2, barW, barH, 3);
        ctx.fill();
      }
    }

    // 4. التوقيع الاختياري
    if (state.showWatermark) {
      ctx.font = `700 ${Math.round(Math.min(W, H) * 0.028)}px "Cairo", sans-serif`;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillText('كن مع اللَّه  |  ترَ اللَّه معك', W / 2, H - pad - Math.round(H * 0.042));
    }

    ctx.restore();
  }

  function startLoop() {
    if (animReq) return;
    const tick = (ts) => {
      drawFrame(ts);
      animReq = requestAnimationFrame(tick);
    };
    animReq = requestAnimationFrame(tick);
  }

  function ensureAudioContext() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
      mediaDest = audioCtx.createMediaStreamDestination();
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      freqData = new Uint8Array(analyser.frequencyBinCount);
      audioSource = audioCtx.createMediaElementSource(audioEl);
      audioSource.connect(analyser);
      analyser.connect(audioCtx.destination);
      analyser.connect(mediaDest);
    }
    if (audioCtx.state === 'suspended') audioCtx.resume();
  }

  function pickMimeType() {
    const candidates = [
      'video/mp4;codecs=avc1,mp4a.40.2',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ];
    for (const m of candidates) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m;
    }
    return '';
  }

  function playSingleAudio(url) {
    return new Promise((resolve) => {
      if (!url) {
        setTimeout(resolve, 4500);
        return;
      }
      audioEl.src = url;
      const cleanup = () => {
        audioEl.onended = null;
        audioEl.onerror = null;
      };
      audioEl.onended = () => { cleanup(); resolve(); };
      audioEl.onerror = () => { cleanup(); setTimeout(resolve, 3000); };
      audioEl.play().catch(() => { cleanup(); setTimeout(resolve, 3000); });
    });
  }

  async function runSequence({ record = false }) {
    if (state.isPlaying || state.isRecording) {
      stopAll();
      return;
    }
    if (state.mode === 'quran' && !state.ayahs.length) {
      await loadAyahs();
      if (!state.ayahs.length) return;
    }

    const playBtn = document.getElementById('reelsPlayBtn');
    const recBtn = document.getElementById('reelsRecordBtn');

    if (record && !window.MediaRecorder) {
      setStatus('متصفحك لا يدعم تسجيل الفيديو المباشر — جرّب Chrome أو Safari حديث، أو حمّل التصميم كصورة.');
      return;
    }

    state.isPlaying = !record;
    state.isRecording = record;
    animStartTs = performance.now();

    const useAudio = Boolean(state.customAudioUrl || (state.mode === 'quran' && state.reciterId !== 'none'));
    if (useAudio) {
      try { ensureAudioContext(); } catch {}
    }

    if (record) {
      recBtn.classList.add('recording');
      recBtn.textContent = '⏹ إيقاف وحفظ';
      playBtn.disabled = true;
      progressWrap.hidden = false;
      progressBar.style.width = '5%';
      setStatus('جاري تسجيل الفيديو... يُرجى إبقاء الصفحة مفتوحة.');

      const stream = canvas.captureStream(30);
      if (useAudio && mediaDest) {
        mediaDest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
      }
      const mimeType = pickMimeType();
      recordedChunks = [];
      recorder = mimeType ? new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3500000 }) : new MediaRecorder(stream);
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recordedChunks.push(e.data);
      };
      recorder.onstop = () => {
        const type = recorder.mimeType || 'video/webm';
        const ext = type.includes('mp4') ? 'mp4' : 'webm';
        const blob = new Blob(recordedChunks, { type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `kon-ma-allah-reel.${ext}`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        setStatus(`تم إنشاء الفيديو وتحميله بنجاح (${ext.toUpperCase()}) ✓`);
        progressBar.style.width = '100%';
      };
      recorder.start(250);
    } else {
      playBtn.textContent = '⏹ إيقاف المعاينة';
      recBtn.disabled = true;
      setStatus('جاري تشغيل المعاينة...');
    }

    if (state.mode === 'custom') {
      if (state.customAudioUrl) {
        audioEl.src = state.customAudioUrl;
        audioEl.play().catch(() => {});
      }
      const steps = state.customDurationSec;
      for (let s = 0; s < steps; s++) {
        if (!state.isPlaying && !state.isRecording) break;
        if (record) progressBar.style.width = `${Math.round(((s + 1) / steps) * 95)}%`;
        await new Promise((r) => setTimeout(r, 1000));
      }
    } else {
      if (state.customAudioUrl) {
        audioEl.src = state.customAudioUrl;
        audioEl.play().catch(() => {});
      }
      for (let i = 0; i < state.ayahs.length; i++) {
        if (!state.isPlaying && !state.isRecording) break;
        state.activeAyahIdx = i;
        const pct = Math.round(((i + 0.2) / state.ayahs.length) * 95);
        if (record) progressBar.style.width = `${pct}%`;
        const url = state.customAudioUrl ? null : state.ayahs[i].audioUrl;
        await playSingleAudio(url);
        if (record) progressBar.style.width = `${Math.round(((i + 1) / state.ayahs.length) * 95)}%`;
      }
    }

    stopAll(true);
  }

  function stopAll(finishedNaturally = false) {
    try { audioEl.pause(); audioEl.currentTime = 0; } catch {}
    if (recorder && recorder.state !== 'inactive') {
      try { recorder.stop(); } catch {}
    }
    state.isPlaying = false;
    state.isRecording = false;

    const playBtn = document.getElementById('reelsPlayBtn');
    const recBtn = document.getElementById('reelsRecordBtn');
    playBtn.textContent = '▶️ معاينة مع الصوت';
    playBtn.disabled = false;
    recBtn.classList.remove('recording');
    recBtn.textContent = '⏺ إنشاء وتحميل الفيديو';
    recBtn.disabled = false;
    if (!finishedNaturally) setStatus('تم الإيقاف.');
  }

  // ربط الأحداث
  container.querySelectorAll('.reels-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.reels-tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const tab = btn.dataset.rtab;
      container.querySelectorAll('.reels-panel').forEach((p) => {
        p.hidden = p.id !== `rpanel-${tab}`;
      });
    });
  });

  container.querySelectorAll('.reels-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.reels-mode-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.mode = btn.dataset.rmode;
      document.getElementById('reelsQuranFields').hidden = state.mode !== 'quran';
      document.getElementById('reelsCustomFields').hidden = state.mode !== 'custom';
      drawFrame(performance.now());
    });
  });

  document.getElementById('reelsLoadAyahsBtn').addEventListener('click', loadAyahs);
  document.getElementById('reelsSubType').addEventListener('change', (e) => {
    state.subType = e.target.value;
    if (state.ayahs.length) loadAyahs();
  });
  document.getElementById('reelsShowSubChk').addEventListener('change', (e) => {
    state.showSub = e.target.checked;
  });
  document.getElementById('reelsCustomText').addEventListener('input', (e) => {
    state.customText = e.target.value;
  });
  document.getElementById('reelsCustomSub').addEventListener('input', (e) => {
    state.customSub = e.target.value;
  });
  document.getElementById('reelsCustomDur').addEventListener('input', (e) => {
    state.customDurationSec = parseInt(e.target.value, 10) || 8;
    document.getElementById('reelsCustomDurVal').textContent = `${state.customDurationSec} ث`;
  });

  document.getElementById('reelsBgUpload').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        state.bgType = 'upload';
        state.bgImage = img;
        container.querySelectorAll('.reels-bg-thumb').forEach((b) => b.classList.remove('active'));
        setStatus('تم استخدام صورتك كخلفية ✓');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });

  document.getElementById('reelsDarkRange').addEventListener('input', (e) => {
    state.darkness = parseInt(e.target.value, 10) / 100;
    document.getElementById('reelsDarkVal').textContent = `${e.target.value}%`;
  });
  document.getElementById('reelsBlurRange').addEventListener('input', (e) => {
    state.blur = parseInt(e.target.value, 10) || 0;
    document.getElementById('reelsBlurVal').textContent = `${state.blur}px`;
  });
  document.getElementById('reelsKenBurnsChk').addEventListener('change', (e) => {
    state.kenBurns = e.target.checked;
  });

  container.querySelectorAll('.reels-ratio-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.reels-ratio-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.ratio = btn.dataset.ratio;
      const spec = RATIOS[state.ratio];
      canvas.width = spec.w;
      canvas.height = spec.h;
      drawFrame(performance.now());
    });
  });

  document.getElementById('reelsFontSelect').addEventListener('change', (e) => {
    state.fontFamily = e.target.value;
  });
  document.getElementById('reelsFontSizeRange').addEventListener('input', (e) => {
    state.fontSize = parseInt(e.target.value, 10) || 52;
    document.getElementById('reelsFontSizeVal').textContent = String(state.fontSize);
  });

  container.querySelectorAll('#reelsTextColors .reels-color-swatch').forEach((sw) => {
    sw.addEventListener('click', () => {
      container.querySelectorAll('#reelsTextColors .reels-color-swatch').forEach((b) => b.classList.remove('active'));
      sw.classList.add('active');
      state.textColor = sw.dataset.color;
    });
  });

  document.getElementById('reelsShowSurahChk').addEventListener('change', (e) => {
    state.showSurahLabel = e.target.checked;
  });
  document.getElementById('reelsShowWaveChk').addEventListener('change', (e) => {
    state.showWave = e.target.checked;
  });
  document.getElementById('reelsWatermarkChk').addEventListener('change', (e) => {
    state.showWatermark = e.target.checked;
  });

  document.getElementById('reelsReciterSelect').addEventListener('change', (e) => {
    state.reciterId = e.target.value;
    if (state.ayahs.length) loadAyahs();
  });

  document.getElementById('reelsAudioUpload').addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (state.customAudioUrl) URL.revokeObjectURL(state.customAudioUrl);
    state.customAudioUrl = URL.createObjectURL(file);
    const note = document.getElementById('reelsCustomAudioName');
    note.hidden = false;
    note.textContent = `🎵 تم اختيار الملف الصوتي: ${file.name}`;
  });

  document.getElementById('reelsPlayBtn').addEventListener('click', () => runSequence({ record: false }));
  document.getElementById('reelsRecordBtn').addEventListener('click', () => runSequence({ record: true }));
  document.getElementById('reelsPngBtn').addEventListener('click', () => {
    try {
      drawFrame(performance.now());
      const a = document.createElement('a');
      a.href = canvas.toDataURL('image/png');
      a.download = 'kon-ma-allah-reel.png';
      a.click();
      setStatus('تم تحميل الصورة بجودة عالية (PNG) ✓');
    } catch {
      setStatus('تعذر تصدير الصورة — جرّب إحدى الخلفيات المتدرجة أو ارفع صورتك من جهازك.');
    }
  });

  renderBgPickers();
  initSurahs().then(() => loadAyahs());
  startLoop();
})();