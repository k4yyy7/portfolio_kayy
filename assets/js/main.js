/* ============================================================
   THE BLACK ARCHIVE — main.js
   Bootstraps the page: hero, about, skills, contact, and the
   Supabase connection handshake.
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

  /* ==========================================================
     HERO — typed role + GSAP line reveal
     ========================================================== */
  function typeRole(el, text, speed, done) {
    if (!el) return;
    if (reduceMotion) { el.textContent = text; if (done) done(); return; }
    var i = 0;
    (function step() {
      if (i < text.length) {
        el.textContent = text.slice(0, ++i);
        setTimeout(step, speed);
      } else if (done) done();
    })();
  }

  function initHero(onRoleReady) {
    var roleEl = $('heroRole');
    var lines = document.querySelectorAll('.hero__title .line > span');

    if (window.gsap && !reduceMotion) {
      // Both endpoints are pinned: the stylesheet hides the lines with
      // translateY(105%), which GSAP reads back as a pixel `y` offset. Tweening
      // `yPercent` alone would leave that pixel offset behind, so the reveal
      // has to own the transform explicitly.
      gsap.fromTo(lines, { y: '105%' }, {
        y: '0%',
        duration: 1.1,
        ease: 'power4.out',
        stagger: 0.12,
        delay: 0.15,
        overwrite: 'auto',
      });
    } else {
      Array.prototype.forEach.call(lines, function (l) { l.style.transform = 'none'; });
    }

    // The role line types itself once the (possibly Supabase-backed) settings
    // have resolved, so the headline always matches what the admin saved.
    if (onRoleReady) {
      onRoleReady(function (roleText) {
        typeRole(roleEl, roleText || 'Full-Stack Developer / Digital Builder / Entrepreneur', 34);
      });
    } else {
      typeRole(roleEl, 'Full-Stack Developer / Digital Builder / Entrepreneur', 34);
    }

    if (window.gsap && window.ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
    }
  }

  /* ==========================================================
     HERO CODE BLOCK — a small, honest snapshot of the work
     ========================================================== */
  function initHeroCode() {
    var box = $('heroCode');
    if (!box) return;

    var lines = [
      '<span class="cb__k">const</span> <span class="cb__f">kayy</span> <span class="cb__p">=</span> <span class="cb__p">{</span>',
      '  <span class="cb__f">name</span><span class="cb__p">:</span> <span class="cb__s">\'Naura Khairun Nisa\'</span><span class="cb__p">,</span>',
      '  <span class="cb__f">role</span><span class="cb__p">:</span> <span class="cb__s">\'Full-Stack Developer\'</span><span class="cb__p">,</span>',
      '  <span class="cb__f">stack</span><span class="cb__p">:</span> <span class="cb__p">[</span><span class="cb__s">\'JS\'</span><span class="cb__p">,</span> <span class="cb__s">\'Laravel\'</span><span class="cb__p">,</span> <span class="cb__s">\'Flutter\'</span><span class="cb__p">],</span>',
      '  <span class="cb__f">building</span><span class="cb__p">:</span> <span class="cb__s">\'products that ship\'</span><span class="cb__p">,</span>',
      '<span class="cb__p">};</span>',
      '<span class="cb__c">// welcome to my workspace</span>',
    ];

    box.innerHTML = lines.map(function (l) {
      return '<span class="cb__line"><span class="cb__inner">' + l + '</span></span>';
    }).join('');

    if (reduceMotion) { box.classList.add('is-typed'); return; }
    setTimeout(function () { box.classList.add('is-typed'); }, 2200);
  }

  /* ==========================================================
     ABOUT — profile, status panel, education timeline
     ========================================================== */
  function renderProfile(p) {
    var roleEl = $('aboutRole');
    if (roleEl) roleEl.textContent = p.role + ' · ' + p.school;

    var descEl = $('aboutIntro');
    if (descEl) descEl.textContent = p.description;

    var nameEl = $('aboutName');
    if (nameEl) nameEl.textContent = p.name;

    var locEl = $('aboutLocation');
    if (locEl) locEl.textContent = p.location;

    var gpaEl = $('factGpa');
    if (gpaEl) gpaEl.textContent = p.gpa;

    var cohortEl = $('factCohort');
    if (cohortEl) cohortEl.textContent = p.cohort;

    var semEl = $('factSemester');
    if (semEl) semEl.textContent = 'Semester ' + D.semester();

    var mailEl = $('aboutEmail');
    if (mailEl) {
      mailEl.textContent = p.email;
      mailEl.setAttribute('data-copy', p.email);
    }

    var statusEl = $('aboutStatusList');
    if (statusEl && p.current) {
      statusEl.innerHTML = p.current.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    }

    var imgEl = $('aboutPortrait');
    if (imgEl && p.portrait) {
      imgEl.src = p.portrait;
      imgEl.alt = p.name;
    }

    var career = $('aboutCareer');
    if (career) career.textContent = p.role + ' at PT Sakura Java Indonesia';
  }

  function renderExperience(list) {
    var wrap = $('aboutTimeline');
    if (!wrap) return;
    if (!list || !list.length) return;
    wrap.innerHTML = list.map(function (e) {
      return '<div class="tl">' +
        '<div class="tl__year">' + esc(e.year) + '</div>' +
        '<div>' +
          '<div class="tl__title">' + esc(e.role) + '</div>' +
          '<div class="tl__org">' + esc(e.org) + (e.location ? ' · ' + esc(e.location) : '') + '</div>' +
          '<div class="tl__desc">' + esc((e.points || [])[0] || '') + '</div>' +
        '</div></div>';
    }).join('');
  }

  function renderSkills(groups) {
    var wrap = $('skillGroups');
    if (!wrap) return;
    wrap.innerHTML = (groups || []).map(function (g) {
      var items = g.items.map(function (i) { return '<span class="tag">' + esc(i) + '</span>'; }).join('');
      return '<div class="skill-group" data-reveal>' +
        '<div class="skill-group__head"><i data-lucide="' + esc(g.icon || 'code-2') + '"></i>' + esc(g.group) + '</div>' +
        '<div class="skill-list">' + items + '</div>' +
      '</div>';
    }).join('');
    if (window.lucide) window.lucide.createIcons();
    if (window.ArchiveUI) window.ArchiveUI.initReveal();
  }

  function renderHobbies(list) {
    var wrap = $('hobbyGrid');
    if (!wrap) return;
    wrap.innerHTML = (list || []).map(function (h) {
      return '<div class="hobby" data-reveal>' +
        '<div class="hobby__ico"><i data-lucide="' + esc(h.icon) + '"></i></div>' +
        '<div class="hobby__name">' + esc(h.name) + '</div>' +
        '<div class="hobby__desc">' + esc(h.desc) + '</div>' +
      '</div>';
    }).join('');
    if (window.lucide) window.lucide.createIcons();
  }

  /* ==========================================================
     CONTACT FORM — keeps the existing Formspree endpoint
     ========================================================== */
  function initContact() {
    var form = document.getElementById('contactForm');
    if (!form) return;
    var status = $('formStatus');
    var btn = form.querySelector('[type="submit"]');

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (status) { status.className = 'form-status'; status.textContent = 'Sending...'; }
      if (btn) btn.disabled = true;

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      })
        .then(function (r) {
          if (!r.ok) throw new Error('bad status');
          form.reset();
          if (status) { status.className = 'form-status is-ok'; status.textContent = 'Message sent. I will reply shortly.'; }
          if (window.ArchiveToast) window.ArchiveToast('Message sent successfully', 'ok');
        })
        .catch(function () {
          if (status) { status.className = 'form-status is-err'; status.textContent = 'Could not send. Please email me directly.'; }
        })
        .finally(function () { if (btn) btn.disabled = false; });
    });
  }

  /* ==========================================================
     BOOT
     ========================================================== */
  function boot() {
    if (window.lucide) window.lucide.createIcons();

    var connected = D.init();
    if (connected) {
      D.whenReady().then(function (ok) {
        if (!ok) return;
        D.subscribeRealtime();
        console.info('[archive] Supabase connected — live data enabled.');
      });
    } else {
      console.info('[archive] Supabase not configured — running in local mode with the built-in archive.');
    }

    D.getProfile().then(renderProfile);
    D.getExperience().then(renderExperience);
    D.getSkills().then(renderSkills);
    renderHobbies(D.SEED.hobbies);

    var settingsPromise = D.getSettings().then(function (s) {
      // The hero headline is stored as one string; split it across the two
      // masked lines so the GSAP reveal still animates both halves.
      if (s.hero_title) {
        var words = String(s.hero_title).trim().split(/\s+/);
        var cut = Math.ceil(words.length / 2);
        var l1 = $('heroHeadline');
        var l2 = $('heroHeadline2');
        if (l1) l1.textContent = words.slice(0, cut).join(' ');
        if (l2) l2.textContent = words.slice(cut).join(' ') || 'THE EXPECTED.';
      }
      var avail = $('heroAvailability');
      if (avail && s.availability) avail.textContent = s.availability;
      var target = $('aboutGoal');
      if (target) target.textContent = window.ArchiveFinance ? window.ArchiveFinance.format(s.financial_target) : s.financial_target;

      // Admin toggle: hide the whole Money Archive from the public site.
      if (s.public_revenue === false) {
        var money = $('money');
        if (money) money.style.display = 'none';
        var heroStat = $('heroRevenue');
        if (heroStat && heroStat.closest('.hero__stat')) heroStat.closest('.hero__stat').style.display = 'none';
      }

      // Admin toggle: hide the Coding Radio player.
      if (s.music_enabled === false) {
        var radio = $('radio');
        if (radio) radio.style.display = 'none';
      }

      return s;
    });

    initHero(function (done) {
      settingsPromise.then(function (s) { done(s.hero_subtitle); });
    });
    settingsPromise.then(function (s) {
      var goal = $('heroTarget');
      if (goal && s.financial_target) {
        var exact = window.ArchiveFinance ? window.ArchiveFinance.format(s.financial_target) : s.financial_target;
        // The hero cell is narrow, so it shows the short form and keeps the
        // exact figure in the tooltip.
        goal.textContent = window.ArchiveFinance && window.ArchiveFinance.formatShort
          ? window.ArchiveFinance.formatShort(s.financial_target)
          : exact;
        goal.title = exact;
      }
    });
    initHeroCode();
    initContact();

    // Kick off the visible modules
    if (window.ArchiveProjects) window.ArchiveProjects.reload();
    if (window.ArchiveFinance) window.ArchiveFinance.reload();
    if (window.ArchiveLogs) window.ArchiveLogs.reload();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  document.addEventListener('DOMContentLoaded', function () {
    if (window.lucide) window.lucide.createIcons();
  });
})();
