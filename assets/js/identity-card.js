/* ============================================================
   KAYY.DEV — identity-card.js
   "THE FALLEN IDENTITY CARD" — a separate component from the
   business card (which stays read-only and untouched).

   Uses only real profile data: name, role, portrait and the
   skills that are actually in the stack.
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

  function fill() {
    var card = $('idCard');
    if (!card) return;

    D.getProfile().then(function (p) {
      var name = $('idCardName');
      if (name) name.textContent = p.name || '';
      var role = $('idCardRole');
      if (role) role.textContent = p.role || '';
      var photo = $('idCardPhoto');
      if (photo && p.portrait) {
        photo.src = p.portrait;
        photo.alt = p.name || '';
      }
    });

    // Only real skills — the first group of the actual stack.
    D.getSkills().then(function (groups) {
      var box = $('idCardSkills');
      if (!box || !groups || !groups.length) return;
      var items = (groups[0].items || []).slice(0, 4);
      box.innerHTML = items.map(function (i) { return '<span>' + esc(i) + '</span>'; }).join('');
    });
  }

  /* ---------------- GRAVITY DROP ---------------- */
  function drop() {
    var card = $('idCard');
    var shadow = $('idCardShadow');
    if (!card || !window.gsap) return;

    if (reduceMotion) {
      card.style.opacity = '1';
      if (shadow) shadow.style.opacity = '0.5';
      return;
    }

    if (shadow) {
      gsap.fromTo(shadow,
        { opacity: 0, scaleX: 0.35 },
        { opacity: 0.55, scaleX: 1, duration: 0.85, ease: 'power2.in' }
      );
    }

    var tl = gsap.timeline();

    // A wide resting tilt makes the card's bounding box stick out of a phone
    // viewport, so the angle is reduced on narrow screens.
    var tilt = window.innerWidth <= 767 ? -3 : -7;

    tl.fromTo(card,
      { y: -320, opacity: 0, rotate: tilt },
      { opacity: 1, duration: 0.12, ease: 'none' }
    )
      .to(card, { y: 0, duration: 0.95, ease: 'power3.in' }, 0)
      .to(card, { y: -52, duration: 0.26, ease: 'power2.out' })
      .to(card, { y: 0, duration: 0.46, ease: 'power2.in' })
      .to(card, { y: -20, duration: 0.22, ease: 'power2.out' })
      .to(card, { y: 0, duration: 0.38, ease: 'power2.in' })
      .to(card, { y: -7, duration: 0.16, ease: 'power2.out' })
      .to(card, { y: 0, duration: 0.26, ease: 'power2.in' });

    // Settle into a slow float once it has landed.
    tl.to(card, {
      y: -9,
      duration: 2.6,
      ease: 'sine.inOut',
      repeat: -1,
      yoyo: true,
    }, '>-0.1');

    if (shadow) {
      gsap.to(shadow, {
        opacity: 0.35,
        scaleX: 0.86,
        duration: 2.6,
        ease: 'sine.inOut',
        repeat: -1,
        yoyo: true,
      });
    }
  }

  /* ---------------- TILT + POINTER LIGHT ---------------- */
  function tilt() {
    var card = $('idCard');
    var sheen = card && card.querySelector('.idcard__sheen');
    if (!card) return;
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return;
    if (reduceMotion || !window.gsap) return;

    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(card, {
        rotationY: px * 14,
        rotationX: -py * 14,
        duration: 0.6,
        ease: 'power2.out',
        transformPerspective: 900,
      });
      if (sheen) {
        sheen.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
        sheen.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
      }
    });

    card.addEventListener('pointerleave', function () {
      gsap.to(card, { rotationY: 0, rotationX: 0, duration: 0.8, ease: 'power2.out' });
    });
  }

  function init() {
    fill();
    drop();
    tilt();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
