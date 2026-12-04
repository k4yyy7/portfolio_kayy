/* ============================================================
   KAYY.DEV — workspace.js
   The IDE shell: file explorer, editor tabs, pane switching,
   bottom panel (terminal / output / problems / timeline),
   keyboard shortcuts and persisted layout.

   Every pane is a real section of the site — opening a file
   switches the editor to it instead of scrolling the page.
   ============================================================ */

(function () {
  'use strict';

  var D = window.ArchiveData;
  var STORE_KEY = 'kayy.workspace.v1';
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(id) { return document.getElementById(id); }

  /* ==========================================================
     FILE TREE
     ========================================================== */
  var TREE = [
    { file: 'welcome.md', type: 'md', pane: 'home' },
    { file: 'about.js', type: 'js', pane: 'about' },
    { file: 'experience.js', type: 'js', pane: 'experience' },
    {
      folder: 'projects', children: [
        { file: 'client-projects.js', type: 'js', pane: 'projects', category: 'client' },
        { file: 'academic-projects.js', type: 'js', pane: 'projects', category: 'academic' },
        { file: 'personal-projects.js', type: 'js', pane: 'projects', category: 'personal' },
        { file: 'experiments.js', type: 'js', pane: 'projects', category: 'experiment' },
      ],
    },
    { file: 'skills.json', type: 'json', pane: 'skills' },
    { file: 'business.js', type: 'js', pane: 'money' },
    { file: 'my-team.js', type: 'js', pane: 'team' },
    {
      folder: 'music', children: [
        { file: 'coding-radio.js', type: 'js', pane: 'radioPane' },
      ],
    },
    { file: 'mindset.js', type: 'js', pane: 'obsession' },
    { file: 'journal.js', type: 'js', pane: 'logs' },
    { file: 'contact.js', type: 'js', pane: 'contact' },
    { file: 'settings.json', type: 'json', pane: 'settings' },
  ];

  var ICONS = { md: 'file-text', js: 'code-2', json: 'braces' };

  /* Activity-bar shortcuts to a file. */
  var VIEW_FILE = {
    projects: 'projects/client-projects.js',
    skills: 'skills.json',
    business: 'business.js',
    team: 'my-team.js',
    radio: 'music/coding-radio.js',
    settings: 'settings.json',
  };

  /* Flat list of every file, with its full path. */
  var FILES = [];
  (function walk(nodes, prefix) {
    nodes.forEach(function (n) {
      if (n.folder) {
        walk(n.children, prefix ? prefix + '/' + n.folder : n.folder);
      } else {
        FILES.push({
          path: prefix ? prefix + '/' + n.file : n.file,
          name: n.file,
          type: n.type,
          pane: n.pane,
          category: n.category || null,
        });
      }
    });
  })(TREE, '');

  function fileByPath(path) {
    for (var i = 0; i < FILES.length; i++) if (FILES[i].path === path) return FILES[i];
    return null;
  }

  /* ==========================================================
     STATE
     ========================================================== */
  var state = {
    open: ['welcome.md'],
    active: 'welcome.md',
    explorerOpen: true,
    panelOpen: false,
    panelView: 'terminal',
  };

  var els = {};

  function save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({
        open: state.open,
        active: state.active,
        explorerOpen: state.explorerOpen,
        panelOpen: state.panelOpen,
      }));
    } catch (e) { /* private mode */ }
  }

  function restore() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (s.open && s.open.length) {
        state.open = s.open.filter(function (p) { return fileByPath(p); });
        if (!state.open.length) state.open = ['welcome.md'];
      }
      if (s.active && fileByPath(s.active)) state.active = s.active;
      if (typeof s.explorerOpen === 'boolean') state.explorerOpen = s.explorerOpen;
      if (typeof s.panelOpen === 'boolean') state.panelOpen = s.panelOpen;
    } catch (e) { /* ignore */ }
  }

  /* ==========================================================
     EXPLORER
     ========================================================== */
  function renderTree() {
    var tree = els.tree;
    if (!tree) return;

    var rows = '<button class="tree__row tree__folder is-open" type="button" data-folder="KAYY.DEV">' +
      '<i class="tree__chevron" data-lucide="chevron-right"></i>' +
      '<i data-lucide="folder-open"></i>' +
      '<span class="tree__label">KAYY.DEV</span></button>' +
      '<div class="tree__children is-open">';

    TREE.forEach(function (node) {
      if (node.folder) {
        rows += '<button class="tree__row tree__folder" type="button" data-folder="' + node.folder + '">' +
          '<i class="tree__chevron" data-lucide="chevron-right"></i>' +
          '<i data-lucide="folder"></i>' +
          '<span class="tree__label">' + node.folder + '</span></button>' +
          '<div class="tree__children">';
        node.children.forEach(function (child) {
          rows += treeRow(child, node.folder);
        });
        rows += '</div>';
      } else {
        rows += treeRow(node, '');
      }
    });

    rows += '</div>';
    tree.innerHTML = rows;

    tree.querySelectorAll('.tree__folder').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var box = btn.nextElementSibling;
        if (!box || !box.classList.contains('tree__children')) return;
        var open = box.classList.toggle('is-open');
        btn.classList.toggle('is-open', open);
        var icon = btn.querySelector('[data-lucide="folder"], [data-lucide="folder-open"]');
        if (icon) {
          icon.setAttribute('data-lucide', open ? 'folder-open' : 'folder');
          if (window.lucide) window.lucide.createIcons();
        }
      });
    });

    tree.querySelectorAll('.tree__file').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openFile(btn.getAttribute('data-path'));
        closeDrawer();
      });
    });

    if (window.lucide) window.lucide.createIcons();
    markActiveTree();
  }

  function treeRow(node, folder) {
    var path = folder ? folder + '/' + node.file : node.file;
    return '<button class="tree__row tree__file tree__file--' + node.type + '" type="button" data-path="' + path + '">' +
      '<i class="tree__icon" data-lucide="' + (ICONS[node.type] || 'file') + '"></i>' +
      '<span class="tree__label">' + node.file + '</span></button>';
  }

  function markActiveTree() {
    if (!els.tree) return;
    els.tree.querySelectorAll('.tree__file').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-path') === state.active);
    });
  }

  /* ==========================================================
     TABS
     ========================================================== */
  function renderTabs() {
    if (!els.tabs) return;
    els.tabs.innerHTML = state.open.map(function (path) {
      var f = fileByPath(path);
      if (!f) return '';
      return '<button class="tab' + (path === state.active ? ' is-active' : '') + '" type="button" data-path="' + path + '" role="tab">' +
        '<i class="tab__icon" data-lucide="' + (ICONS[f.type] || 'file') + '"></i>' +
        '<span class="tab__name">' + f.name + '</span>' +
        '<span class="tab__close" data-close="' + path + '" role="button" aria-label="Close ' + f.name + '"><i data-lucide="x"></i></span>' +
        '</button>';
    }).join('');

    els.tabs.querySelectorAll('.tab').forEach(function (tab) {
      tab.addEventListener('click', function (e) {
        var close = e.target.closest('[data-close]');
        if (close) {
          e.stopPropagation();
          closeTab(close.getAttribute('data-close'));
          return;
        }
        openFile(tab.getAttribute('data-path'));
      });
    });

    if (window.lucide) window.lucide.createIcons();

    var active = els.tabs.querySelector('.tab.is-active');
    if (active && active.scrollIntoView) {
      active.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  /* ==========================================================
     PANES
     ========================================================== */
  function paneEl(pane) {
    return document.querySelector('.pane[data-file], #' + pane);
  }

  function setActivePane(path) {
    var f = fileByPath(path);
    if (!f) return;
    var target = document.getElementById(f.pane);
    if (!target) return;

    document.querySelectorAll('.pane').forEach(function (p) {
      var on = p === target;
      p.classList.toggle('is-active', on);
      if (on) p.removeAttribute('hidden');
      else p.setAttribute('hidden', '');
    });

    // The project vault shares one pane between four explorer files, so the
    // matching category filter is applied when such a file is opened.
    if (f.category && window.ArchiveProjects && window.ArchiveProjects.setCategory) {
      window.ArchiveProjects.setCategory(f.category);
    }

    // The Coding Radio pane is about the player, so it comes out of the dock.
    if (f.pane === 'radioPane' && window.ArchiveRadio && window.ArchiveRadio.open) {
      window.ArchiveRadio.open();
    }

    if (window.ArchiveUI && window.ArchiveUI.initReveal) window.ArchiveUI.initReveal(target);

    state.active = path;
    renderTabs();
    markActiveTree();
    updateStatus(f);
    save();
  }

  function openFile(path) {
    if (!fileByPath(path)) return;
    if (state.open.indexOf(path) === -1) state.open.push(path);
    setActivePane(path);
  }

  function closeTab(path) {
    var i = state.open.indexOf(path);
    if (i === -1) return;
    state.open.splice(i, 1);
    if (!state.open.length) {
      state.open = ['welcome.md'];
      setActivePane('welcome.md');
      return;
    }
    if (state.active === path) {
      var next = state.open[Math.min(i, state.open.length - 1)];
      setActivePane(next);
    } else {
      save();
    }
  }

  /* ==========================================================
     STATUS BAR
     ========================================================== */
  function updateStatus(f) {
    if (els.statusFile) els.statusFile.textContent = f ? f.path : '';
    if (els.statusMode) {
      var mode = f && f.type === 'md' ? 'Markdown'
        : f && f.type === 'json' ? 'JSON'
        : 'JavaScript';
      els.statusMode.innerHTML = '<i data-lucide="code"></i> ' + mode;
      if (window.lucide) window.lucide.createIcons();
    }
  }

  function updateCursor() {
    if (!els.statusCursor) return;
    var pane = document.querySelector('.pane.is-active');
    if (!pane) return;
    var line = 1, col = 1;
    var sel = window.getSelection();
    if (sel && sel.rangeCount && pane.contains(sel.anchorNode)) {
      var pre = pane.querySelector('pre, .codeblock, .obsession__line');
      if (pre) {
        var range = sel.getRangeAt(0).cloneRange();
        range.selectNodeContents(pre);
        range.setEnd(sel.anchorNode, sel.anchorOffset);
        var upto = range.toString().split('\n');
        line = upto.length;
        col = upto[upto.length - 1].length + 1;
      }
    }
    els.statusCursor.textContent = 'Ln ' + line + ', Col ' + col;
  }

  /* ==========================================================
     EXPLORER VISIBILITY
     ========================================================== */
  function isNarrow() { return window.innerWidth <= 1023; }

  function setExplorer(open) {
    state.explorerOpen = open;
    if (!els.explorer) return;
    if (isNarrow()) {
      els.explorer.classList.toggle('is-open', open);
      if (els.scrim) {
        els.scrim.hidden = !open;
        els.scrim.classList.toggle('is-open', open);
      }
    } else {
      els.explorer.hidden = !open;
    }
    save();
  }

  function closeDrawer() {
    if (isNarrow()) setExplorer(false);
  }

  function toggleExplorer() { setExplorer(!state.explorerOpen); }

  /* ==========================================================
     BOTTOM PANEL
     ========================================================== */
  var PANEL_VIEWS = {
    terminal: 'panelTermView',
    output: 'panelOutputView',
    problems: 'panelProblemsView',
    timeline: 'panelTimelineView',
  };

  function setPanelView(view) {
    if (!PANEL_VIEWS[view]) return;
    state.panelView = view;
    document.querySelectorAll('.panel__tab').forEach(function (t) {
      t.classList.toggle('is-active', t.getAttribute('data-panel') === view);
    });
    document.querySelectorAll('.panel__view').forEach(function (v) {
      v.classList.toggle('is-active', v.id === PANEL_VIEWS[view]);
    });
    if (view === 'terminal') {
      greetPanel();
      var input = $('panelTermInput');
      if (input) setTimeout(function () { input.focus(); }, 40);
    }
    if (view === 'output') renderOutput();
    if (view === 'problems') renderProblems();
    if (view === 'timeline') renderTimeline();
  }

  function setPanel(open) {
    state.panelOpen = open;
    if (!els.panel) return;
    els.panel.classList.toggle('is-collapsed', !open);
    if (els.panelToggle) {
      els.panelToggle.innerHTML = open
        ? '<i data-lucide="chevron-down"></i>'
        : '<i data-lucide="chevron-up"></i>';
      if (window.lucide) window.lucide.createIcons();
    }
    if (open) setPanelView(state.panelView);
    syncPanelHeight();
    save();
  }

  /* The radio player and the floating buttons are anchored to the bottom of
     the viewport, so they have to clear the open panel as well. */
  function syncPanelHeight() {
    if (!els.panel) return;
    document.documentElement.style.setProperty('--panel-h', els.panel.offsetHeight + 'px');
  }

  function togglePanel() { setPanel(!state.panelOpen); }

  function greetPanel() {
    var out = $('panelTermOut');
    if (!out || out.dataset.greeted) return;
    out.dataset.greeted = '1';
    if (window.ArchiveTerminal) {
      window.ArchiveTerminal.run('help', out);
    } else {
      out.innerHTML = '<div class="term__line">Terminal is still loading…</div>';
    }
  }

  /* ---------------- OUTPUT (real state only) ---------------- */
  function renderOutput() {
    var box = $('panelOutput');
    if (!box) return;

    var rows = [];

    rows.push('<h4>Workspace</h4>');
    rows.push('<div><b>Brand</b>  KAYY.DEV</div>');
    rows.push('<div><b>Author</b>  ' + esc(D.SEED.profile.name) + '</div>');
    rows.push('<div><b>Open files</b>  ' + state.open.length + '</div>');
    rows.push('<div><b>Active file</b>  ' + esc(state.active) + '</div>');

    box.innerHTML = rows.join('');

    D.whenReady().then(function (connected) {
      var configured = !!(D.CFG.supabaseUrl && D.CFG.supabaseAnonKey);
      var source = [];
      source.push('<h4>Data source</h4>');
      source.push('<div><b>Supabase</b>  ' + (connected
        ? '<span class="ok">connected</span>'
        : '<span class="warn">' + (configured ? 'schema not installed' : 'not configured') + '</span>') + '</div>');
      source.push('<div><b>Mode</b>  ' + (connected ? 'live data' : 'local seed data') + '</div>');

      return Promise.all([
        D.getProjects(), D.getSkills(), D.getExperience(), D.getLogs(),
      ]).then(function (r) {
        source.push('<h4>Content</h4>');
        source.push('<div><b>Projects</b>  ' + r[0].length + '</div>');
        source.push('<div><b>Skill groups</b>  ' + r[1].length + '</div>');
        source.push('<div><b>Experience entries</b>  ' + r[2].length + '</div>');
        source.push('<div><b>Log entries</b>  ' + r[3].length + '</div>');
        source.push('<h4>Sync</h4>');
        source.push('<div><b>Last check</b>  ' + new Date().toLocaleTimeString('id-ID') + '</div>');
        box.innerHTML = rows.concat(source).join('');
      });
    });
  }

  /* ---------------- PROBLEMS (only real ones) ---------------- */
  function renderProblems() {
    var box = $('panelProblems');
    if (!box) return;

    var rows = [];

    if (!D.isConnected()) {
      var configured = !!(D.CFG.supabaseUrl && D.CFG.supabaseAnonKey);
      if (configured) {
        rows.push('<div class="warn">⚠ Supabase is configured but the schema is not installed yet — the workspace is running on the local seed.</div>');
        rows.push('<div class="info">Fix: run the files in <b>supabase/migrations/</b> in the Supabase SQL Editor, in order.</div>');
      } else {
        rows.push('<div class="warn">⚠ Supabase is not configured — business figures and admin-managed content fall back to the local seed.</div>');
        rows.push('<div class="info">Fix: add your project URL and anon key in <b>assets/js/config.js</b>.</div>');
      }
    }

    // Verify the bundled audio files instead of assuming they are fine.
    var tracks = [];
    (D.SEED.playlists || []).forEach(function (pl) {
      (pl.tracks || []).forEach(function (t) { tracks.push(t.src); });
    });

    Promise.all(tracks.map(function (src) {
      return fetch(src, { method: 'HEAD' })
        .then(function (r) { return { src: src, ok: r.ok, size: Number(r.headers.get('content-length') || 0) }; })
        .catch(function () { return { src: src, ok: true, size: -1 }; });
    })).then(function (results) {
      results.forEach(function (r) {
        if (!r.ok) rows.push('<div class="err">✕ Missing audio file: ' + esc(r.src) + '</div>');
        else if (r.size === 0) rows.push('<div class="warn">⚠ Empty audio file: ' + esc(r.src) + ' — the player skips it.</div>');
      });
      if (!rows.length) rows.push('<div class="ok">✓ No problems detected.</div>');
      box.innerHTML = rows.join('');
    });

    box.innerHTML = rows.join('') || '<div class="info">Checking…</div>';
  }

  /* ---------------- TIMELINE (builder's log) ---------------- */
  function renderTimeline() {
    var box = $('panelTimeline');
    if (!box) return;
    D.getLogs().then(function (list) {
      if (!list || !list.length) {
        box.innerHTML = '<div class="info">No log entries yet.</div>';
        return;
      }
      var rows = ['<h4>Builder\'s log</h4>'];
      list.forEach(function (l) {
        rows.push('<div><b>' + esc(l.title || '') + '</b> — <span class="info">' + esc(l.category || 'Update') + '</span> · ' + esc(l.date || '') + '</div>');
      });
      box.innerHTML = rows.join('');
    });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ==========================================================
     SCROLL (pane-scoped)
     ========================================================== */
  function activeScroller() {
    var pane = document.querySelector('.pane.is-active');
    return pane || document.scrollingElement;
  }

  function onScroll() {
    var sc = activeScroller();
    if (!sc) return;
    var max = sc.scrollHeight - sc.clientHeight;
    var pct = max > 0 ? Math.min(sc.scrollTop / max, 1) : 0;
    if (els.progress) els.progress.style.transform = 'scaleX(' + pct + ')';
    if (els.toTop) els.toTop.classList.toggle('is-show', sc.scrollTop > 240);
  }

  /* ==========================================================
     KEYBOARD
     ========================================================== */
  function isTyping(el) {
    return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
  }

  function initKeys() {
    document.addEventListener('keydown', function (e) {
      var mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleExplorer();
        return;
      }
      if (mod && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        togglePanel();
        return;
      }
      if (mod && e.key.toLowerCase() === 'w') {
        e.preventDefault();
        closeTab(state.active);
        return;
      }
      if (e.key === 'Escape') {
        if (isNarrow() && state.explorerOpen) closeDrawer();
      }
    });
  }

  /* ==========================================================
     BRAND
     ========================================================== */
  function applyBrand() {
    var cfg = window.ARCHIVE_CONFIG || {};
    if (cfg.siteName) {
      document.title = cfg.siteName + ' — ' + (cfg.siteTagline || 'Inside My Workspace');
    }
    var brand = $('setBrand');
    if (brand) brand.textContent = cfg.brand || cfg.siteName || 'KAYY.DEV';
    var author = $('setAuthor');
    if (author) author.textContent = cfg.author || D.SEED.profile.name;
    var business = $('setBusiness');
    if (business) business.textContent = cfg.business || 'CODE CODER KAYY';
  }

  /* ==========================================================
     INIT
     ========================================================== */
  function init() {
    els.tree = $('explorerTree');
    els.tabs = $('tabs');
    els.explorer = $('explorer');
    els.scrim = $('explorerScrim');
    els.panel = $('panel');
    els.panelToggle = $('panelToggle');
    els.statusFile = $('statusFile');
    els.statusMode = $('statusMode');
    els.statusCursor = $('statusCursor');
    els.progress = $('scrollProgress');
    els.toTop = $('toTop');

    restore();
    applyBrand();
    // On a narrow screen the explorer is an overlay drawer, so it starts closed.
    if (isNarrow()) state.explorerOpen = false;
    renderTree();
    renderTabs();

    // Explorer toggle (activity bar + panel header)
    var collapse = $('explorerCollapse');
    if (collapse) collapse.addEventListener('click', toggleExplorer);
    if (els.scrim) els.scrim.addEventListener('click', closeDrawer);

    var activity = $('activity');
    if (activity) {
      activity.addEventListener('click', function (e) {
        var btn = e.target.closest('.activity__btn');
        if (!btn) return;
        var view = btn.getAttribute('data-view');
        if (view === 'explorer') { toggleExplorer(); return; }
        if (view === 'search') {
          if (window.ArchivePalette) window.ArchivePalette.open();
          return;
        }
        var path = VIEW_FILE[view];
        if (path) {
          openFile(path);
          if (isNarrow()) closeDrawer();
        }
      });
    }

    // Panel
    document.querySelectorAll('.panel__tab').forEach(function (t) {
      t.addEventListener('click', function () { setPanelView(t.getAttribute('data-panel')); });
    });
    if (els.panelToggle) els.panelToggle.addEventListener('click', togglePanel);

    var clear = $('panelClear');
    if (clear) {
      clear.addEventListener('click', function () {
        var out = $('panelTermOut');
        if (out) { out.innerHTML = ''; delete out.dataset.greeted; }
      });
    }

    // Panel terminal input
    var form = $('panelTermForm');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = $('panelTermInput');
        if (!input || !window.ArchiveTerminal) return;
        var v = input.value;
        input.value = '';
        window.ArchiveTerminal.run(v, $('panelTermOut'));
      });
    }

    // Hero buttons and any other in-page "open file" trigger
    document.addEventListener('click', function (e) {
      var trigger = e.target.closest('[data-open-file]');
      if (!trigger) return;
      openFile(trigger.getAttribute('data-open-file'));
    });

    // Palette hint
    var hint = $('paletteHint');
    if (hint) hint.addEventListener('click', function () { if (window.ArchivePalette) window.ArchivePalette.open(); });

    // Settings shortcut into the business card
    var biz = $('setBizCard');
    if (biz) biz.addEventListener('click', function () { if (window.ArchiveBizCard) window.ArchiveBizCard.open(); });

    // Back to top now scrolls the active pane, not the window.
    if (els.toTop) {
      els.toTop.addEventListener('click', function () {
        var sc = activeScroller();
        if (sc && sc.scrollTo) sc.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    }

    // Pane-scoped scroll listeners (the window itself never scrolls).
    document.querySelectorAll('.pane').forEach(function (pane) {
      pane.addEventListener('scroll', onScroll, { passive: true });
    });
    window.addEventListener('resize', function () {
      if (!isNarrow()) {
        if (els.explorer) els.explorer.classList.remove('is-open');
        if (els.scrim) { els.scrim.hidden = true; els.scrim.classList.remove('is-open'); }
      }
      syncPanelHeight();
      onScroll();
    });
    document.addEventListener('selectionchange', updateCursor);

    initKeys();

    // Restore the layout.
    setExplorer(state.explorerOpen);
    setPanel(state.panelOpen);
    setActivePane(state.active);
    onScroll();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ArchiveWorkspace = {
    openFile: openFile,
    closeTab: closeTab,
    setActivePane: setActivePane,
    toggleExplorer: toggleExplorer,
    togglePanel: togglePanel,
    setPanelView: setPanelView,
    state: state,
  };
})();
