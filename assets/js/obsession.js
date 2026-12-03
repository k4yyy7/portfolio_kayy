/* ============================================================
   THE BLACK ARCHIVE — obsession.js
   The Obsession Room: scroll-driven editorial statements and a
   live milestone counter tied to the real revenue goal.
   ============================================================ */

(function () {
  'use strict';

  var D = window.ArchiveData;

  function init() {
    var room = document.getElementById('obsession');
    if (!room) return;

    var lines = Array.prototype.slice.call(room.querySelectorAll('.obsession__line'));
    var progress = room.querySelector('.obsession__progress span');

    /* The room is a pane now, so it scrolls on its own instead of the
       window doing it. Both the active line and the progress bar are
       measured against that container. */
    var scroller = room;

    /* ---- Active line follows the pane centre ---- */
    if ('IntersectionObserver' in window && lines.length) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            lines.forEach(function (l) { l.classList.remove('is-active'); });
            en.target.classList.add('is-active');
          }
        });
      }, { root: scroller, rootMargin: '-45% 0px -45% 0px', threshold: 0 });
      lines.forEach(function (l) { io.observe(l); });
    } else {
      lines.forEach(function (l, i) { if (i === 0) l.classList.add('is-active'); });
    }

    /* ---- Section progress bar ---- */
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var total = scroller.scrollHeight - scroller.clientHeight;
        var scrolled = Math.min(Math.max(scroller.scrollTop, 0), Math.max(total, 1));
        if (progress) progress.style.width = (total > 0 ? (scrolled / total) * 100 : 0) + '%';
        ticking = false;
      });
    }
    scroller.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* ---- Live milestone counter (real goal progress) ---- */
    var counterEl = document.getElementById('obsessionCounter');
    var labelEl = document.getElementById('obsessionCounterLabel');

    function paintCounter() {
      if (!counterEl) return;
      D.getMetrics().then(function (m) {
        var target = Number(m.target || D.CFG.financialTarget);
        var total = Number(m.totalRevenue || 0);
        var pct = target > 0 ? Math.min((total / target) * 100, 100) : 0;
        counterEl.textContent = pct.toFixed(2) + '%';
        if (labelEl) {
          labelEl.textContent = total > 0
            ? 'OF THE TARGET · ' + (window.ArchiveFinance ? window.ArchiveFinance.format(total) : total)
            : 'OF THE TARGET · BUILDING FROM ZERO';
        }
      });
    }

    paintCounter();
    // The first read can happen before Supabase is connected; repaint once the
    // client is live and again whenever realtime pushes new figures.
    D.on('ready', paintCounter);
    D.on('finance', paintCounter);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
