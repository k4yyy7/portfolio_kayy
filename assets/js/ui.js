/* ============================================================
   THE BLACK ARCHIVE — ui.js
   Chrome: loader, cursor, nav, scroll reveal, progress,
   toasts, command palette, back-to-top, clock.
   ============================================================ */

(function () {
  'use strict';

  var D = window.ArchiveData;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------- LOADER ---------------- */
  function initLoader() {
    var el = document.getElementById('loader');
    if (!el) return;
    var pct = el.querySelector('.loader__pct');
    var bar = el.querySelector('.loader__bar span');
    var label = el.querySelector('.loader__label');
    var steps = ['Compiling', 'Indexing archive', 'Rendering', 'Ready'];
    var p = 0, i = 0;

    var tick = setInterval(function () {
      p += Math.random() * 14 + 6;
      if (p > 100) p = 100;
      if (pct) pct.textContent = String(Math.floor(p)).padStart(3, '0') + '%';
      if (bar) bar.style.right = 100 - p + '%';
      if (label) {
        var idx = Math.min(steps.length - 1, Math.floor((p / 100) * steps.length));
        if (idx !== i) { i = idx; label.textContent = steps[idx]; }
      }
      if (p >= 100) {
        clearInterval(tick);
        setTimeout(function () {
          el.classList.add('is-done');
          document.body.classList.add('is-loaded');
          setTimeout(function () { el.remove(); }, 800);
        }, 260);
      }
    }, reduceMotion ? 40 : 170);

    // Safety net: never trap the user behind the loader.
    setTimeout(function () {
      if (el && el.parentNode && !el.classList.contains('is-done')) {
        el.classList.add('is-done');
        document.body.classList.add('is-loaded');
      }
    }, 6000);
  }

  /* ---------------- CUSTOM CURSOR ---------------- */
  function initCursor() {
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return;
    var cursor = document.getElementById('cursor');
    if (!cursor) return;

    var dot = cursor.querySelector('.cursor__dot');
    var ring = cursor.querySelector('.cursor__ring');
    var mx = window.innerWidth / 2, my = window.innerHeight / 2;
    var dx = mx, dy = my, rx = mx, ry = my;

    document.addEventListener('mousemove', function (e) {
      mx = e.clientX; my = e.clientY;
      if (dot) { dot.style.left = mx + 'px'; dot.style.top = my + 'px'; }
    }, { passive: true });

    (function loop() {
      rx += (mx - rx) * 0.14;
      ry += (my - ry) * 0.14;
      if (ring) { ring.style.left = rx + 'px'; ring.style.top = ry + 'px'; }
      requestAnimationFrame(loop);
    })();

    var HOVER = 'a, button, [role="button"], .card, input, textarea, select, .term__qitem, .palette__item';
    document.addEventListener('mouseover', function (e) {
      if (e.target.closest && e.target.closest(HOVER)) cursor.classList.add('is-hover');
    });
    document.addEventListener('mouseout', function (e) {
      if (e.target.closest && e.target.closest(HOVER)) cursor.classList.remove('is-hover');
    });
    document.addEventListener('mouseleave', function () { cursor.classList.add('is-hidden'); });
    document.addEventListener('mouseenter', function () { cursor.classList.remove('is-hidden'); });
  }

  /* ---------------- HERO SPOTLIGHT ---------------- */
  function initSpotlight() {
    var spot = document.querySelector('.hero__spot');
    if (!spot) return;
    if (window.matchMedia('(hover: none), (pointer: coarse)').matches) return;
    document.addEventListener('mousemove', function (e) {
      // The spotlight lives inside a scrolling pane, so the pointer position
      // is measured against the element itself rather than the viewport.
      var r = spot.getBoundingClientRect();
      if (!r.width || !r.height) return;
      spot.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
      spot.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
    }, { passive: true });
  }

  /* ---------------- REVEAL ON SCROLL ---------------- */
  var revealObserver = null;

  function initReveal(root) {
    var scope = root || document;
    var els = scope.querySelectorAll('[data-reveal]');
    if (!els.length) return;
    if (reduceMotion || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            var d = parseInt(en.target.getAttribute('data-reveal-delay') || '0', 10);
            setTimeout(function () { en.target.classList.add('is-visible'); }, d);
            revealObserver.unobserve(en.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });
    }
    els.forEach(function (el) {
      if (!el.classList.contains('is-visible')) revealObserver.observe(el);
    });
  }

  /* ---------------- NAV ---------------- */
  /* The old single-scroll navigation is gone: the workspace shell owns
     the explorer, the tabs and the pane scrolling. Only the in-page
     anchor handling is kept, and it now opens a file instead of
     scrolling the window. */
  function initAnchors() {
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        var id = this.getAttribute('href');
        if (!id || id === '#') return;
        var target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        var file = target.getAttribute('data-file');
        if (file && window.ArchiveWorkspace) window.ArchiveWorkspace.openFile(file);
        else if (target.scrollIntoView) {
          target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      });
    });
  }

  /* ---------------- MINI CONTROL DOCK ---------------- */
  /* The dock folds down to its expand button, so the floating controls
     take up as little room as possible when they are not needed. */
  function initDock() {
    var dock = document.getElementById('miniDock');
    var btn = document.getElementById('dockToggle');
    if (!dock || !btn) return;

    function setIcon(name) {
      var ico = btn.querySelector('svg');
      if (ico) ico.remove();
      var holder = document.createElement('i');
      holder.setAttribute('data-lucide', name);
      btn.insertBefore(holder, btn.firstChild);
      if (window.lucide) window.lucide.createIcons();
    }

    btn.addEventListener('click', function () {
      var collapsed = dock.classList.toggle('is-collapsed');
      var label = collapsed ? 'Expand the dock' : 'Collapse the dock';
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      setIcon(collapsed ? 'chevron-down' : 'chevron-up');
    });
  }

  /* ---------------- TOASTS ---------------- */
  function toast(msg, kind) {
    var stack = document.getElementById('toastStack');
    if (!stack) return;
    var t = document.createElement('div');
    t.className = 'toast toast--' + (kind || 'ok');
    t.textContent = msg;
    stack.appendChild(t);
    setTimeout(function () {
      t.classList.add('is-out');
      setTimeout(function () { t.remove(); }, 400);
    }, 3600);
  }
  window.ArchiveToast = toast;

  /* ---------------- CLOCK ---------------- */
  function initClock() {
    var el = document.getElementById('statusClock');
    if (!el) return;
    function tick() {
      var d = new Date();
      var hh = String(d.getHours()).padStart(2, '0');
      var mm = String(d.getMinutes()).padStart(2, '0');
      var ss = String(d.getSeconds()).padStart(2, '0');
      el.textContent = 'IDN · ' + hh + ':' + mm + ':' + ss;
    }
    tick();
    setInterval(tick, 1000);
  }

  /* ---------------- CONNECTION STATE ---------------- */
  function initConn() {
    var status = document.getElementById('connStatus');
    var dot = document.getElementById('statusDot');
    var label = document.getElementById('statusConn');
    if (!status && !label) return;

    function set(connected) {
      if (status) {
        status.classList.toggle('is-online', connected);
        var txt = status.querySelector('span');
        if (txt) txt.textContent = connected ? 'live' : 'local';
      }
      if (dot) dot.classList.toggle('is-online', connected);
      if (label) label.textContent = connected ? 'Supabase live' : 'Local mode';
    }

    set(D.isConnected());
    D.on('ready', function () { set(true); });
  }

  /* ---------------- COPY EMAIL ---------------- */
  function initCopy() {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-copy]');
      if (!btn) return;
      e.preventDefault();
      var text = btn.getAttribute('data-copy');
      var done = function () {
        toast('Copied: ' + text, 'ok');
        var label = btn.querySelector('[data-copy-label]');
        if (label) {
          var old = label.textContent;
          label.textContent = 'Copied';
          setTimeout(function () { label.textContent = old; }, 1600);
        }
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text, done); });
      } else {
        fallbackCopy(text, done);
      }
    });
  }
  function fallbackCopy(text, cb) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); cb(); } catch (e) { window.ArchiveToast('Copy failed', 'error'); }
    ta.remove();
  }

  /* ---------------- COMMAND PALETTE ---------------- */
  function initPalette() {
    var palette = document.getElementById('palette');
    if (!palette) return;
    var input = palette.querySelector('.palette__input');
    var list = palette.querySelector('.palette__list');

    var commands = [
      { label: 'Open welcome.md', icon: 'home', action: function () { close(); openFile('welcome.md'); } },
      { label: 'Open about.js', icon: 'user', action: function () { close(); openFile('about.js'); } },
      { label: 'Open experience.js', icon: 'briefcase', action: function () { close(); openFile('experience.js'); } },
      { label: 'Open the Project Vault', icon: 'folder', action: function () { close(); openFile('projects/client-projects.js'); } },
      { label: 'Open business.js', icon: 'trending-up', action: function () { close(); openFile('business.js'); } },
      { label: 'Open my-team.js', icon: 'users', action: function () { close(); openFile('my-team.js'); } },
      { label: 'Open skills.json', icon: 'layers', action: function () { close(); openFile('skills.json'); } },
      { label: 'Open mindset.js', icon: 'flame', action: function () { close(); openFile('mindset.js'); } },
      { label: "Open journal.js", icon: 'book-open', action: function () { close(); openFile('journal.js'); } },
      { label: 'Open contact.js', icon: 'mail', action: function () { close(); openFile('contact.js'); } },
      { label: 'Open settings.json', icon: 'settings', action: function () { close(); openFile('settings.json'); } },
      { label: 'Open the Coding Radio', icon: 'music', action: function () { close(); openFile('music/coding-radio.js'); } },
      { label: 'Open Terminal', icon: 'terminal', kbd: '`', action: function () { close(); openTerminal(); } },
      { label: 'Toggle bottom panel', icon: 'panel-bottom', kbd: 'Ctrl J', action: function () { close(); if (window.ArchiveWorkspace) window.ArchiveWorkspace.togglePanel(); } },
      { label: 'Toggle explorer', icon: 'panel-left', kbd: 'Ctrl B', action: function () { close(); if (window.ArchiveWorkspace) window.ArchiveWorkspace.toggleExplorer(); } },
      { label: 'Start Auto Explore', icon: 'compass', action: function () { close(); if (window.ArchiveAutoExplore) window.ArchiveAutoExplore.start(); } },
      { label: 'Toggle Coding Radio', icon: 'disc-3', action: function () { close(); window.ArchiveRadio && window.ArchiveRadio.togglePanel(); } },
      { label: 'Open Business Card', icon: 'credit-card', action: function () { close(); window.ArchiveBizCard && window.ArchiveBizCard.open(); } },
      { label: 'Copy email address', icon: 'clipboard', action: function () { close(); copyEmail(); } },
      { label: 'GitHub Profile', icon: 'github', action: function () { close(); window.open('https://github.com/k4yyy7', '_blank', 'noopener'); } },
    ];

    function openFile(path) {
      if (window.ArchiveWorkspace) window.ArchiveWorkspace.openFile(path);
    }

    var sel = 0;
    function render(q) {
      var needle = (q || '').trim().toLowerCase();
      var hits = commands.filter(function (c) {
        return !needle || c.label.toLowerCase().indexOf(needle) !== -1;
      });
      if (sel >= hits.length) sel = 0;
      if (!hits.length) {
        list.innerHTML = '<div class="palette__empty">No matching command</div>';
        return;
      }
      list.innerHTML = hits.map(function (c, i) {
        return '<button class="palette__item' + (i === sel ? ' is-sel' : '') + '" data-i="' + i + '">' +
          '<i data-lucide="' + c.icon + '"></i><span>' + c.label + '</span>' +
          (c.kbd ? '<kbd>' + c.kbd + '</kbd>' : '') + '</button>';
      }).join('');
      if (window.lucide) window.lucide.createIcons();
      list.querySelectorAll('.palette__item').forEach(function (b) {
        b.addEventListener('click', function () {
          var c = hits[parseInt(b.getAttribute('data-i'), 10)];
          if (c) c.action();
        });
        b.addEventListener('mouseenter', function () {
          sel = parseInt(b.getAttribute('data-i'), 10);
          list.querySelectorAll('.palette__item').forEach(function (x) { x.classList.remove('is-sel'); });
          b.classList.add('is-sel');
        });
      });
    }

    function open() {
      palette.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      sel = 0;
      render(input.value);
      setTimeout(function () { input.focus(); }, 40);
    }
    function close() {
      palette.classList.remove('is-open');
      document.body.style.overflow = '';
    }
    window.ArchivePalette = { open: open, close: close };

    input.addEventListener('input', function () { sel = 0; render(this.value); });
    palette.querySelector('.palette__backdrop').addEventListener('click', close);
    input.addEventListener('keydown', function (e) {
      var items = list.querySelectorAll('.palette__item');
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        sel = Math.min(sel + 1, items.length - 1);
        render(input.value);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        sel = Math.max(sel - 1, 0);
        render(input.value);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (items[sel]) items[sel].click();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
    });

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        palette.classList.contains('is-open') ? close() : open();
      }
      if (e.key === 'Escape' && palette.classList.contains('is-open')) close();
    });
  }

  function copyEmail() {
    var mail = D.SEED.profile.email;
    if (navigator.clipboard) navigator.clipboard.writeText(mail).then(function () { toast('Email copied', 'ok'); });
    else toast(mail, 'ok');
  }

  /* ---------------- TERMINAL LAUNCHER HOOK ---------------- */
  function openTerminal() {
    if (window.ArchiveTerminal) window.ArchiveTerminal.open();
  }
  window.ArchiveOpenTerminal = openTerminal;

  /* ---------------- INIT ---------------- */
  function init() {
    initLoader();
    initCursor();
    initSpotlight();
    initAnchors();
    initReveal();
    initClock();
    initConn();
    initCopy();
    initPalette();
    initDock();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.ArchiveUI = { toast: toast, reduceMotion: reduceMotion, initReveal: initReveal };
})();
