/* ============================================================
   THE BLACK ARCHIVE — projects.js
   Project vault: filters, search, sort, detail modal.
   ============================================================ */

(function () {
  'use strict';

  var D = window.ArchiveData;
  var state = { all: [], view: [], category: 'all', query: '', sort: 'newest', viewMode: 'list' };

  var CATEGORIES = [
    { key: 'all', label: 'All' },
    { key: 'academic', label: 'Academic' },
    { key: 'personal', label: 'Personal' },
    { key: 'client', label: 'Client' },
    { key: 'business', label: 'Business' },
    { key: 'experiment', label: 'Experiments' },
  ];

  var CAT_LABEL = {
    academic: 'Academic',
    personal: 'Personal',
    client: 'Client',
    business: 'Business',
    experiment: 'Experiments',
  };

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  var CAT_ICON = {
    academic: 'graduation-cap',
    personal: 'user-round',
    client: 'briefcase',
    business: 'shopping-bag',
    experiment: 'flask-conical',
  };

  /* ---------------- RENDER GRID ---------------- */
  function cardHtml(p) {
    var techs = (p.technologies || []).slice(0, 4)
      .map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('');

    var thumb = p.thumbnail
      ? '<img src="' + esc(p.thumbnail) + '" alt="' + esc(p.title) + '" loading="lazy" decoding="async" onerror="this.remove()">'
      : '';
    var fallback = '<div class="card__thumb-fallback">' + esc(CAT_LABEL[p.category] || 'Project') + '</div>';

    var links = '';
    if (p.github) {
      links += '<a class="card__link" href="' + esc(p.github) + '" target="_blank" rel="noopener" data-stop><i data-lucide="github"></i>Source</a>';
    }
    if (p.demo) {
      links += '<a class="card__link" href="' + esc(p.demo) + '" target="_blank" rel="noopener" data-stop><i data-lucide="play"></i>Demo</a>';
    }

    return (
      '<button class="card" data-slug="' + esc(p.slug) + '">' +
        '<div class="card__media">' + thumb + fallback +
          '<div class="card__flags">' +
            '<span class="card__cat">' + esc(CAT_LABEL[p.category] || p.category || 'Project') + '</span>' +
            (p.featured ? '<span class="card__feat">Featured</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="card__body">' +
          '<h3 class="card__title">' + esc(p.title) + '</h3>' +
          '<p class="card__desc">' + esc(p.description) + '</p>' +
          '<div class="card__tags">' + techs + '</div>' +
          '<div class="card__foot"><span>' + esc(p.year || '') + (p.status ? ' · ' + esc(p.status) : '') + '</span>' +
          '<span class="card__links">' + links + '</span></div>' +
        '</div>' +
      '</button>'
    );
  }

  /* One compact row per project — the same shape as the file explorer on the
     left, so the vault reads as a list of files instead of a wall of cards. */
  function rowHtml(p) {
    var catLabel = CAT_LABEL[p.category] || p.category || 'Project';
    var meta = '<span class="vrow__cat">' + esc(catLabel) + '</span>';
    if (p.year) meta += '<span>' + esc(p.year) + '</span>';
    // The status often repeats the category, so it is only shown when it adds
    // something.
    if (p.status && String(p.status).toLowerCase() !== catLabel.toLowerCase()) {
      meta += '<span>' + esc(p.status) + '</span>';
    }
    if (p.featured) meta += '<span class="vrow__feat">Featured</span>';

    return (
      '<button class="vrow" type="button" data-slug="' + esc(p.slug) + '">' +
        '<i class="vrow__icon" data-lucide="' + esc(CAT_ICON[p.category] || 'file-code') + '"></i>' +
        '<span class="vrow__main">' +
          '<span class="vrow__title">' + esc(p.title) + '</span>' +
          '<span class="vrow__desc">' + esc(p.description) + '</span>' +
        '</span>' +
        '<span class="vrow__meta">' + meta + '</span>' +
        '<i class="vrow__chev" data-lucide="chevron-right"></i>' +
      '</button>'
    );
  }

  function render() {
    var grid = document.getElementById('vaultGrid');
    var count = document.getElementById('vaultCount');
    if (!grid) return;

    var q = state.query.trim().toLowerCase();
    var list = state.all.filter(function (p) {
      if (state.category !== 'all' && p.category !== state.category) return false;
      if (!q) return true;
      var hay = [p.title, p.description, (p.technologies || []).join(' '), p.year, p.status]
        .join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    list.sort(function (a, b) {
      if (state.sort === 'oldest') {
        return (a.year || '').localeCompare(b.year || '') || a.title.localeCompare(b.title);
      }
      if (state.sort === 'featured') {
        if (a.featured !== b.featured) return a.featured ? -1 : 1;
        return (b.year || '').localeCompare(a.year || '') || a.title.localeCompare(b.title);
      }
      return (b.year || '').localeCompare(a.year || '') || a.title.localeCompare(b.title);
    });

    state.view = list;

    if (count) {
      count.textContent = list.length + (list.length === 1 ? ' project' : ' projects') +
        (state.category !== 'all' ? ' in ' + (CAT_LABEL[state.category] || state.category) : '');
    }

    if (!list.length) {
      grid.innerHTML =
        '<div class="empty"><h4>No projects match</h4>' +
        '<p>Try a different filter or clear the search field.</p></div>';
      return;
    }

    grid.className = state.viewMode === 'list' ? 'vault__list' : 'vault__grid';

    grid.innerHTML = list.map(state.viewMode === 'list' ? rowHtml : cardHtml).join('');
    if (window.lucide) window.lucide.createIcons();

    grid.querySelectorAll('.card, .vrow').forEach(function (item) {
      item.addEventListener('click', function (e) {
        if (e.target.closest('[data-stop]')) return;
        openModal(item.getAttribute('data-slug'));
      });
    });
  }

  /* ---------------- MODAL ---------------- */
  function openModal(slug) {
    var p = state.all.find(function (x) { return x.slug === slug; });
    if (!p) return;

    var modal = document.getElementById('projectModal');
    var panel = modal.querySelector('.modal__panel');
    if (!modal || !panel) return;

    var hero = p.thumbnail
      ? '<img src="' + esc(p.thumbnail) + '" alt="' + esc(p.title) + '" onerror="this.remove()">'
      : '';
    var gallery = (p.gallery || []).map(function (g) {
      return '<div class="modal__shot"><img src="' + esc(g) + '" alt="' + esc(p.title) + '" loading="lazy" onerror="this.remove()"></div>';
    }).join('');

    var techs = (p.technologies || []).map(function (t) {
      return '<span class="tag">' + esc(t) + '</span>';
    }).join('');

    var actions = '';
    if (p.github) actions += '<a class="btn btn--solid" href="' + esc(p.github) + '" target="_blank" rel="noopener"><i data-lucide="github"></i>Source Code</a>';
    if (p.demo) actions += '<a class="btn" href="' + esc(p.demo) + '" target="_blank" rel="noopener"><i data-lucide="external-link"></i>Live Demo</a>';

    var blocks = '';
    if (p.overview || p.description) {
      blocks += '<div class="modal__block"><h5>Overview</h5><p>' + esc(p.description) + '</p></div>';
    }
    if (p.problem) blocks += '<div class="modal__block"><h5>The Problem</h5><p>' + esc(p.problem) + '</p></div>';
    if (p.solution) blocks += '<div class="modal__block"><h5>The Solution</h5><p>' + esc(p.solution) + '</p></div>';
    if (p.contribution) blocks += '<div class="modal__block"><h5>My Contribution</h5><p>' + esc(p.contribution) + '</p></div>';
    if (techs) blocks += '<div class="modal__block"><h5>Technologies</h5><div class="card__tags">' + techs + '</div></div>';
    if (gallery) blocks += '<div class="modal__block"><h5>Screenshots</h5><div class="modal__shots">' + gallery + '</div></div>';

    var catLabel = CAT_LABEL[p.category] || p.category;
    panel.innerHTML =
      '<button class="modal__close" data-close aria-label="Close"><i data-lucide="x"></i></button>' +
      '<div class="modal__hero">' + hero + '</div>' +
      '<div class="modal__head">' +
        '<h3 class="modal__title">' + esc(p.title) + '</h3>' +
        '<div class="modal__meta">' +
          '<span>' + esc(catLabel) + '</span>' +
          (p.year ? '<span>' + esc(p.year) + '</span>' : '') +
          (p.status && String(p.status).toLowerCase() !== String(catLabel).toLowerCase()
            ? '<span>' + esc(p.status) + '</span>' : '') +
          (p.featured ? '<span>Featured</span>' : '') +
        '</div>' +
      '</div>' +
      '<div class="modal__body">' + blocks +
        (actions ? '<div class="modal__actions">' + actions + '</div>' : '') +
      '</div>';

    if (window.lucide) window.lucide.createIcons();

    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    panel.scrollTop = 0;
    modal.querySelector('[data-close]').addEventListener('click', closeModal);
  }

  function closeModal() {
    var modal = document.getElementById('projectModal');
    if (!modal) return;
    modal.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  /* ---------------- CONTROLS ---------------- */
  function setCategory(key) {
    state.category = key;
    var filters = document.getElementById('vaultFilters');
    if (filters) {
      filters.querySelectorAll('.filter').forEach(function (x) {
        x.classList.toggle('is-active', x.getAttribute('data-cat') === key);
      });
    }
    render();
  }

  function updateToggleIcon() {
    var btn = document.getElementById('vaultViewToggle');
    if (!btn) return;
    var toGrid = state.viewMode === 'list';
    btn.innerHTML = '<i data-lucide="' + (toGrid ? 'layout-grid' : 'list') + '"></i>';
    btn.setAttribute('title', toGrid ? 'Switch to card view' : 'Switch to list view');
    btn.setAttribute('aria-label', toGrid ? 'Switch to card view' : 'Switch to list view');
    if (window.lucide) window.lucide.createIcons();
  }

  function initControls() {
    var filters = document.getElementById('vaultFilters');
    if (filters) {
      filters.innerHTML = CATEGORIES.map(function (c) {
        return '<button class="filter' + (c.key === 'all' ? ' is-active' : '') + '" data-cat="' + c.key + '">' + c.label + '</button>';
      }).join('');
      filters.addEventListener('click', function (e) {
        var b = e.target.closest('.filter');
        if (!b) return;
        setCategory(b.getAttribute('data-cat'));
      });
    }

    var search = document.getElementById('vaultSearch');
    if (search) {
      var t = null;
      search.addEventListener('input', function () {
        clearTimeout(t);
        var v = this.value;
        t = setTimeout(function () { state.query = v; render(); }, 180);
      });
    }

    var sort = document.getElementById('vaultSort');
    if (sort) {
      sort.addEventListener('change', function () {
        state.sort = this.value;
        render();
      });
    }

    var toggle = document.getElementById('vaultViewToggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        state.viewMode = state.viewMode === 'list' ? 'grid' : 'list';
        updateToggleIcon();
        render();
      });
    }
    updateToggleIcon();

    var modal = document.getElementById('projectModal');
    if (modal) {
      modal.querySelector('.modal__backdrop').addEventListener('click', closeModal);
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        var m = document.getElementById('projectModal');
        if (m && m.classList.contains('is-open')) closeModal();
      }
    });
  }

  /* ---------------- LOAD ---------------- */
  function load() {
    var grid = document.getElementById('vaultGrid');
    if (grid) {
      grid.innerHTML = new Array(6).fill(
        '<div class="skel skel-card"></div>'
      ).join('');
    }
    return D.getProjects().then(function (list) {
      state.all = list || [];
      render();
    });
  }

  function init() {
    initControls();
    load();
    // The first load() can run before the Supabase handshake completes, in
    // which case it falls back to the local seed. Refetch once it connects.
    D.on('ready', load);
    D.on('projects', load);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ArchiveProjects = { reload: load, open: openModal, close: closeModal, setCategory: setCategory, state: state };
})();
