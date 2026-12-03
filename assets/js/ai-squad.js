/* ============================================================
   KAYY.DEV — ai-squad.js
   "MY AI SQUAD" — the four tools I work with, rendered from
   the seed data. Nothing here claims a partnership or an
   autonomous agent: these are tools I drive.
   ============================================================ */

(function () {
  'use strict';

  var D = window.ArchiveData;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function cardHtml(m, i) {
    return '<button class="squad__card" type="button" data-i="' + i + '" aria-expanded="false">' +
      '<span class="squad__icon"><i data-lucide="' + esc(m.icon || 'bot') + '"></i></span>' +
      '<span class="squad__name">' + esc(m.name) + '</span>' +
      '<span class="squad__role">' + esc(m.role) + '</span>' +
      '<span class="squad__desc">' + esc(m.desc) + '</span>' +
      '<span class="squad__more">' + esc(m.detail || '') + '</span>' +
      '</button>';
  }

  function render() {
    var grid = $('squadGrid');
    if (!grid) return;

    var squad = D.SEED.aiSquad || [];
    if (!squad.length) {
      grid.innerHTML = '<div class="empty"><b>No squad entries yet.</b><br>Add them in <b>assets/js/data.js</b> under <b>SEED.aiSquad</b>.</div>';
      return;
    }

    grid.innerHTML = squad.map(cardHtml).join('');

    grid.querySelectorAll('.squad__card').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var open = btn.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open && window.gsap && !reduceMotion) {
          gsap.fromTo(btn.querySelector('.squad__more'),
            { opacity: 0, y: -4 },
            { opacity: 1, y: 0, duration: 0.35, ease: 'power2.out' }
          );
        }
      });
    });

    if (window.lucide) window.lucide.createIcons();
  }

  function init() {
    render();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
