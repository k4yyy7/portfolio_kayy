/* ============================================================
   THE BLACK ARCHIVE — bizcard.js
   Upgraded draggable digital business card.
   Drag, tilt-on-hover, JSON download, and live profile data.
   ============================================================ */

(function () {
  'use strict';

  var D = window.ArchiveData;
  var wrap, backdrop, card, isOpen = false, dragging = false, offX = 0, offY = 0;

  function $(id) { return document.getElementById(id); }

  function buildJson() {
    var p = D.SEED.profile;
    return {
      name: p.name,
      title: p.role,
      email: p.email,
      phone: p.phone,
      location: p.location,
      github: p.github,
      linkedin: p.linkedin,
      instagram: p.instagram,
      youtube: p.youtube,
      link: p.github,
    };
  }

  function renderCode() {
    var pre = document.getElementById('bizCode');
    if (!pre) return;
    var data = buildJson();
    var lines = Object.keys(data).map(function (k) {
      return '<span class="bizcard__pun">  </span><span class="bizcard__key">"' + k + '</span>: <span class="bizcard__str">"' + data[k] + '"</span>';
    });
    pre.innerHTML =
      '<span class="bizcard__pun">{</span><br>' +
      lines.join(',<br>') +
      '<br><span class="bizcard__pun">}</span>';
  }

  function position() {
    if (!wrap) return;
    var w = wrap.offsetWidth || 520;
    var h = wrap.offsetHeight || 320;
    var x = Math.max(16, (window.innerWidth - w) / 2);
    var y = Math.max(70, (window.innerHeight - h) / 2);
    wrap.style.left = x + 'px';
    wrap.style.top = y + 'px';
  }

  function open() {
    if (!wrap || isOpen) return;
    isOpen = true;
    position();
    wrap.classList.add('is-open');
    backdrop.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function close() {
    if (!wrap || !isOpen) return;
    isOpen = false;
    wrap.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  /* ---------------- DRAG ---------------- */
  function startDrag(e) {
    if (e.target.closest('[data-nodrag]')) return;
    var ev = e.touches ? e.touches[0] : e;
    dragging = true;
    wrap.classList.add('is-dragging');
    var r = wrap.getBoundingClientRect();
    offX = ev.clientX - r.left;
    offY = ev.clientY - r.top;
    if (e.cancelable) e.preventDefault();
  }

  function onDrag(e) {
    if (!dragging) return;
    var ev = e.touches ? e.touches[0] : e;
    var x = Math.max(6, Math.min(window.innerWidth - wrap.offsetWidth - 6, ev.clientX - offX));
    var y = Math.max(6, Math.min(window.innerHeight - wrap.offsetHeight - 6, ev.clientY - offY));
    wrap.style.left = x + 'px';
    wrap.style.top = y + 'px';
    if (e.cancelable) e.preventDefault();
  }

  function endDrag() {
    dragging = false;
    if (wrap) wrap.classList.remove('is-dragging');
  }

  /* ---------------- TILT ---------------- */
  function initTilt() {
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return;
    card.addEventListener('mousemove', function (e) {
      if (dragging) return;
      var r = card.getBoundingClientRect();
      var x = e.clientX - r.left;
      var y = e.clientY - r.top;
      card.style.setProperty('--rx', ((y - r.height / 2) / 22).toFixed(3) + 'deg');
      card.style.setProperty('--ry', ((r.width / 2 - x) / 22).toFixed(3) + 'deg');
    });
    card.addEventListener('mouseleave', function () {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  }

  function init() {
    wrap = $('bizCard');
    backdrop = $('bizCardBackdrop');
    card = $('bizCardInner');
    if (!wrap || !backdrop || !card) return;

    renderCode();

    var fab = $('bizCardFab');
    if (fab) fab.addEventListener('click', open);
    backdrop.addEventListener('click', close);

    var closeBtn = $('bizCardClose');
    if (closeBtn) closeBtn.addEventListener('click', close);

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isOpen) close();
    });

    wrap.addEventListener('mousedown', startDrag);
    wrap.addEventListener('touchstart', startDrag, { passive: false });
    document.addEventListener('mousemove', onDrag);
    document.addEventListener('touchmove', onDrag, { passive: false });
    document.addEventListener('mouseup', endDrag);
    document.addEventListener('touchend', endDrag);

    initTilt();

    var dl = $('bizCardDownload');
    if (dl) {
      dl.addEventListener('click', function (e) {
        e.stopPropagation();
        var blob = new Blob([JSON.stringify(buildJson(), null, 2)], { type: 'application/json' });
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'Naura-Khairun-Nisa-Business-Card.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
        if (window.ArchiveToast) window.ArchiveToast('Business card downloaded', 'ok');
      });
    }

    window.addEventListener('resize', function () { if (isOpen) position(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ArchiveBizCard = { open: open, close: close };
})();
