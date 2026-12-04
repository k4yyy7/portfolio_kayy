/* ============================================================
   KAYY.DEV — auto-explore.js
   A guided tour through the workspace: it opens the files one
   by one so a visitor can see the whole thing without
   touching anything.

   It yields the moment the visitor takes over — a scroll, a
   click, or a file opened by hand.
   ============================================================ */

(function () {
  'use strict';

  var TOUR = [
    'welcome.md',
    'about.js',
    'experience.js',
    'projects/client-projects.js',
    'skills.json',
    'business.js',
    'my-team.js',
    'music/coding-radio.js',
    'mindset.js',
    'journal.js',
    'contact.js',
    'settings.json',
  ];

  var DWELL = 5200;
  var PROJECT_DWELL = 3800;

  var btn, bar, timer = null, index = -1, running = false;

  function $(id) { return document.getElementById(id); }

  /* The tour is driven by one button in the floating mini dock. It carries
     the progress of the tour and nothing else — no panel, no labels. */
  function build() {
    btn = $('dockAuto');
    bar = $('dockAutoBar');
    if (!btn) return;

    btn.addEventListener('click', function () {
      running ? stop() : start();
    });

    if (window.lucide) window.lucide.createIcons();
    setLabel('Start auto explore');
  }

  function setLabel(t) {
    if (!btn) return;
    // The label is a tooltip: the button itself stays an icon only.
    btn.setAttribute('title', t);
  }

  function setIcon(name) {
    if (!btn) return;
    var ico = btn.querySelector('svg');
    if (ico) ico.remove();
    var holder = document.createElement('i');
    holder.setAttribute('data-lucide', name);
    btn.insertBefore(holder, btn.firstChild);
    if (window.lucide) window.lucide.createIcons();
  }

  function progress(pct) {
    if (bar) bar.style.width = Math.max(0, Math.min(100, pct)) + '%';
  }

  function step() {
    index++;
    if (index >= TOUR.length) { stop(true); return; }
    var path = TOUR[index];
    if (window.ArchiveWorkspace) window.ArchiveWorkspace.openFile(path);
    progress(((index + 1) / TOUR.length) * 100);
    setLabel('EXPLORING · ' + path.split('/').pop());
    if (path.indexOf('projects/') === 0) { tourProjects(); return; }
    timer = setTimeout(step, DWELL);
  }

  /* The vault is one file in the explorer, so the tour walks through the
     projects themselves: every project opens as a detail view, one after
     the other, before the tour moves on. */
  function tourProjects() {
    var P = window.ArchiveProjects;
    if (!P) { timer = setTimeout(step, DWELL); return; }

    // Show the whole vault while touring, not just the category of the file.
    if (P.setCategory) P.setCategory('all');

    var list = (P.state && P.state.all ? P.state.all : []).slice();
    if (!list.length) { timer = setTimeout(step, DWELL); return; }

    var i = 0;
    function showNext() {
      if (!running) return;
      if (i >= list.length) {
        if (P.close) P.close();
        timer = setTimeout(step, DWELL);
        return;
      }
      var p = list[i++];
      P.open(p.slug);
      setLabel('EXPLORING · ' + p.title);
      timer = setTimeout(function () {
        if (P.close) P.close();
        showNext();
      }, PROJECT_DWELL);
    }
    showNext();
  }

  function start() {
    if (!window.ArchiveWorkspace) return;
    running = true;
    index = -1;
    progress(0);
    setIcon('square');
    setLabel('Stop auto explore');
    if (btn) {
      btn.classList.add('is-active');
      btn.setAttribute('aria-pressed', 'true');
      btn.setAttribute('aria-label', 'Stop auto explore');
    }
    timer = setTimeout(step, 600);
  }

  function pause() {
    running = false;
    clearTimeout(timer);
    setIcon('mouse-pointer-click');
    setLabel('Start auto explore');
    if (btn) {
      btn.classList.remove('is-active');
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', 'Start auto explore');
    }
  }

  function stop(finished) {
    running = false;
    clearTimeout(timer);
    index = -1;
    // A project detail may still be open when the tour is stopped.
    if (window.ArchiveProjects && window.ArchiveProjects.close) window.ArchiveProjects.close();
    setIcon('mouse-pointer-click');
    setLabel(finished ? 'Explore done' : 'Start auto explore');
    if (btn) {
      btn.classList.remove('is-active');
      btn.setAttribute('aria-pressed', 'false');
      btn.setAttribute('aria-label', 'Start auto explore');
    }
    progress(finished ? 100 : 0);
  }

  /* ---------------- YIELD TO THE VISITOR ---------------- */
  function watchManualInput() {
    // A scroll inside the editor means the visitor wants to read it themselves.
    document.addEventListener('wheel', function () { if (running) pause(); }, { passive: true });
    document.addEventListener('touchmove', function () { if (running) pause(); }, { passive: true });

    // Any file opened by hand ends the tour.
    document.addEventListener('click', function (e) {
      if (!running) return;
      if (e.target.closest('.tree__file, .tab, .activity__btn')) pause();
    }, true);

    document.addEventListener('keydown', function (e) {
      if (running && e.key === 'Escape') stop();
    });
  }

  function init() {
    build();
    watchManualInput();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ArchiveAutoExplore = { start: start, pause: pause, stop: stop };
})();
