// ==================== صحبة الفجر (Fajr Companion) ====================
(function () {
  const STORAGE_KEY = 'kon_fajr_companion_v1';

  const ADHKAR_FAJR = [
    { id: 'sayyid', title: 'سيد الاستغفار', text: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ...', target: 1 },
    { id: 'tasbih', title: 'التسبيح والتهليل', text: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', target: 100 },
    { id: 'istighfar', title: 'الاستغفار بالأسحار', text: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ وَأَتُوبُ إِلَيْهِ', target: 100 },
    { id: 'morning3', title: 'المعوّذات والكلمات الثلاث', text: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ...', target: 3 },
  ];

  const CHECKLIST_FAJR = [
    { id: 'wudu', label: 'الوضوء والسكينة قبل الأذان' },
    { id: 'sunnah', label: 'ركعتا سنة الفجر' },
    { id: 'fard', label: 'صلاة الفجر في وقتها' },
    { id: 'adhkar', label: 'أذكار الصباح بعد الصلاة' },
    { id: 'wird', label: 'قراءة ورد الفجر من المصحف' },
  ];

  
  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function getFajrStatusText() {
    const prayerTimes = window.KonPrayerModule && window.KonPrayerModule.times;
    if (!prayerTimes || !prayerTimes.Fajr) return 'متابعة يومية للفجر';
    const [hh, mm] = String(prayerTimes.Fajr).split(':').map(Number);
    if (Number.isNaN(hh) || Number.isNaN(mm)) return 'متابعة يومية للفجر';
    const now = new Date();
    const fajrDate = new Date(now);
    fajrDate.setHours(hh, mm, 0, 0);
    const diffMin = Math.round((fajrDate - now) / 60000);
    if (diffMin > 0) return `متبقي على الفجر ${diffMin} دقيقة`;
    if (diffMin >= -90) return 'وقت الفجر جارٍ الآن';
    return 'تمت صلاة الفجر لهذا اليوم';
  }

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (raw.dayKey && raw.dayKey !== todayKey()) { return { dayKey: todayKey(), tab: raw.tab || 'adhkar', doneIds: [], counts: {}, wirdPages: Number(raw.wirdPages) > 0 ? Number(raw.wirdPages) : 2, wirdDoneToday: false }; }
      return {
        dayKey: todayKey(),
        tab: raw.tab || 'adhkar',
        doneIds: Array.isArray(raw.doneIds) ? raw.doneIds : [],
        counts: raw.counts && typeof raw.counts === 'object' ? raw.counts : {},
        wirdPages: Number(raw.wirdPages) > 0 ? Number(raw.wirdPages) : 2,
        wirdDoneToday: Boolean(raw.wirdDoneToday),
      };
    } catch (_) {
      return { dayKey: todayKey(), tab: 'adhkar', doneIds: [], counts: {}, wirdPages: 2, wirdDoneToday: false };
    }
  }

  let state = loadState();

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
  }

  function toggleDone(id) {
    if (state.doneIds.includes(id)) {
      state.doneIds = state.doneIds.filter((x) => x !== id);
    } else {
      state.doneIds.push(id);
    }
    saveState();
    render();
  }

  function incCount(id, target) {
    const cur = Number(state.counts[id] || 0);
    state.counts[id] = cur >= target ? 0 : cur + 1;
    if (state.counts[id] === target && !state.doneIds.includes(id)) {
      state.doneIds.push(id);
    }
    saveState();
    render();
  }

  function render() {
    const host = document.getElementById('konFajrCompanionRoot');
    if (!host) return;

    const totalTasks = CHECKLIST_FAJR.length + ADHKAR_FAJR.length + 1;
    const completedTasks =
      CHECKLIST_FAJR.filter((i) => state.doneIds.includes(i.id)).length +
      ADHKAR_FAJR.filter((i) => state.doneIds.includes(i.id)).length +
      (state.wirdDoneToday ? 1 : 0);

    let bodyHtml = '';
    if (state.tab === 'checklist') {
      bodyHtml = `<div class="kon-fajr-list">${CHECKLIST_FAJR.map((item) => {
        const done = state.doneIds.includes(item.id);
        return `<div class="kon-fajr-item ${done ? 'is-done' : ''}">
          <div><strong>${item.label}</strong></div>
          <button type="button" class="kon-fajr-check" data-toggle-id="${item.id}">${done ? 'تم ✓' : 'إتمام'}</button>
        </div>`;
      }).join('')}</div>`;
    } else if (state.tab === 'wird') {
      bodyHtml = `<div class="kon-fajr-wird-box">
        <div>
          <strong>ورد الفجر اليومي</strong>
          <div style="opacity:0.8;font-size:0.9rem;">الهدف: ${state.wirdPages} صفحات من المصحف</div>
        </div>
        <div style="display:flex;gap:0.4rem;flex-wrap:wrap;">
          <button type="button" class="kon-fajr-btn is-ghost" data-wird-step="-1">-</button>
          <button type="button" class="kon-fajr-btn is-ghost" data-wird-step="1">+</button>
          <button type="button" class="kon-fajr-btn" data-wird-done="1">${state.wirdDoneToday ? 'أتممت الورد ✓' : 'تسجيل إتمام الورد'}</button>
        </div>
      </div>`;
    } else {
      bodyHtml = `<div class="kon-fajr-list">${ADHKAR_FAJR.map((item) => {
        const count = Number(state.counts[item.id] || 0);
        const done = state.doneIds.includes(item.id);
        return `<div class="kon-fajr-item ${done ? 'is-done' : ''}">
          <div>
            <strong>${item.title}</strong>
            <div style="font-size:0.92rem;margin-top:0.2rem;">${item.text}</div>
          </div>
          <button type="button" class="kon-fajr-check" data-count-id="${item.id}" data-target="${item.target}">${count} / ${item.target}</button>
        </div>`;
      }).join('')}</div>`;
    }

    host.innerHTML = `
      <section class="kon-fajr-card" aria-label="صحبة الفجر">
        <div class="kon-fajr-header">
          <h3 class="kon-fajr-title">صحبة الفجر</h3>
          <span class="kon-fajr-badge">${getFajrStatusText()} • إنجاز اليوم: ${completedTasks} / ${totalTasks}</span>
        </div>
        <div class="kon-fajr-tabs" role="tablist">
          <button type="button" class="kon-fajr-tab ${state.tab === 'adhkar' ? 'is-active' : ''}" data-fajr-tab="adhkar">أذكار الفجر</button>
          <button type="button" class="kon-fajr-tab ${state.tab === 'checklist' ? 'is-active' : ''}" data-fajr-tab="checklist">محطات الفجر</button>
          <button type="button" class="kon-fajr-tab ${state.tab === 'wird' ? 'is-active' : ''}" data-fajr-tab="wird">ورد المصحف</button>
        </div>
        ${bodyHtml}
        <div class="kon-fajr-actions">
          <button type="button" class="kon-fajr-btn" id="konFajrOpenMushafBtn">فتح ورد المصحف</button>
          <button type="button" class="kon-fajr-btn is-ghost" id="konFajrResetBtn">إعادة ضبط اليوم</button>
        </div>
      </section>
    `;

    host.querySelectorAll('[data-fajr-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tab = btn.dataset.fajrTab;
        saveState();
        render();
      });
    });
    host.querySelectorAll('[data-toggle-id]').forEach((btn) => {
      btn.addEventListener('click', () => toggleDone(btn.dataset.toggleId));
    });
    host.querySelectorAll('[data-count-id]').forEach((btn) => {
      btn.addEventListener('click', () => incCount(btn.dataset.countId, Number(btn.dataset.target || 1)));
    });
    host.querySelectorAll('[data-wird-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.wirdPages = Math.max(1, state.wirdPages + Number(btn.dataset.wirdStep || 0));
        saveState();
        render();
      });
    });
    const wirdDoneBtn = host.querySelector('[data-wird-done]');
    if (wirdDoneBtn) {
      wirdDoneBtn.addEventListener('click', () => {
        state.wirdDoneToday = !state.wirdDoneToday;
        saveState();
        render();
      });
    }
    const resetBtn = document.getElementById('konFajrResetBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        state.doneIds = [];
        state.counts = {};
        state.wirdDoneToday = false;
        saveState();
        render();
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', render);
  } else {
    render();
  }

  
    const openMushafBtn = document.getElementById('konFajrOpenMushafBtn');
    if (openMushafBtn) {
      openMushafBtn.addEventListener('click', () => {
        const quranNav = document.querySelector('[data-nav="quran"], [data-nav="mushaf"], [data-nav="listen"]');
        if (quranNav) quranNav.click();
      });
    }

  window.KonFajrCompanion = { render };
})();
