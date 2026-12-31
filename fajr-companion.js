// ==================== صحبة الفجر (قريباً) ====================
(function () {
  function renderFajrSoon() {
    const host = document.getElementById('konFajrCompanionRoot');
    if (!host) return;
    host.innerHTML = `
      <section class="kon-fajr-soon-card" aria-label="صحبة الفجر">
        <div class="kon-fajr-soon-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 3v2.5"/>
            <path d="M4.9 10.9l1.8 1.8"/>
            <path d="M19.1 10.9l-1.8 1.8"/>
            <path d="M3 18h18"/>
            <path d="M6.5 18a5.5 5.5 0 0 1 11 0"/>
          </svg>
        </div>
        <h3 class="kon-fajr-soon-title">صحبة الفجر</h3>
        <span class="kon-fajr-soon-pill">قريباً</span>
        <p class="kon-fajr-soon-desc">نُعدّ تجربة متكاملة لأذكار الفجر وورد المصحف قريباً بإذن اللَّه.</p>
      </section>
    `;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', renderFajrSoon);
  } else {
    renderFajrSoon();
  }

  window.KonFajrCompanion = { render: renderFajrSoon };
})();
