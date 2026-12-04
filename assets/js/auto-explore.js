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

  var pill, label, bar, playBtn, timer = null, index = -1, running = false;

  function $(id) { return document.getElementById(id); }

  function build() {
    pill = document.createElement('div');
    pill.className = 'autopilot';
    pill.innerHTML =
      '<span class="autopilot__label">AUTO EXPLORE</span>' +
      '<span class="autopilot__track"><span class="autopilot__bar"></span></span>' +
      '<button class="autopilot__btn" type="button" aria-label="Start auto explore"><i data-lucide="play"></i></button>' +
      '<button class="autopilot__btn" type="button" aria-label="Stop auto explore"><i data-lucide="x"></i></button>';
    document.body.appendChild(pill);

    label = pill.querySelector('.autopilot__label');
    bar = pill.querySelector('.autopilot__bar');
    playBtn = pill.querySelectorAll('.autopilot__btn')[0];

    playBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      running ? pause() : start();
    });
    pill.querySelectorAll('.autopilot__btn')[1].addEventListener('click', function (e) {
      e.stopPropagation();
      stop();
    });
    pill.addEventListener('click', function () {
      running ? pause() : start();
    });

    if (window.lucide) window.lucide.createIcons();
    setLabel('AUTO EXPLORE');
  }

  function setLabel(t) { if (label) label.textContent = t; }

  function setIcon(name) {
    if (!playBtn) return;
    playBtn.innerHTML = '<i data-lucide="' + name + '"></i>';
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
    setIcon('pause');
    setLabel('EXPLORING…');
    timer = setTimeout(step, 600);
  }

  function pause() {
    running = false;
    clearTimeout(timer);
    setIcon('play');
    setLabel('PAUSED');
  }

  function stop(finished) {
    running = false;
    clearTimeout(timer);
    index = -1;
    // A project detail may still be open when the tour is stopped.
    if (window.ArchiveProjects && window.ArchiveProjects.close) window.ArchiveProjects.close();
    setIcon('play');
    setLabel(finished ? 'EXPLORE DONE' : 'AUTO EXPLORE');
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
