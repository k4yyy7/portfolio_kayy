/* ============================================================
   THE BLACK ARCHIVE — logs.js
   Builder's Log: chronological development journal.
   ============================================================ */

(function () {
  'use strict';

  var D = window.ArchiveData;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function render(list) {
    var wrap = document.getElementById('logList');
    if (!wrap) return;
    if (!list || !list.length) {
      wrap.innerHTML = '<div class="empty"><h4>No entries yet</h4><p>The journal is waiting for its first entry.</p></div>';
      return;
    }

    wrap.innerHTML = list.map(function (l) {
      var tags = (l.tags || []).map(function (t) {
        return '<span class="tag">' + esc(t) + '</span>';
      }).join('');
      return (
        '<article class="log" data-reveal>' +
          '<div class="log__date">' + esc(l.date || '') +
            (l.category ? '<span class="log__cat">' + esc(l.category) + '</span>' : '') +
          '</div>' +
          '<h3 class="log__title">' + esc(l.title) + '</h3>' +
          '<p class="log__excerpt">' + esc(l.excerpt) + '</p>' +
          (l.content ? '<div class="log__body">' + esc(l.content) + '</div>' : '') +
          (l.image ? '<img class="log__img" src="' + esc(l.image) + '" alt="" loading="lazy" onerror="this.remove()">' : '') +
          (tags ? '<div class="card__tags" style="margin-top:.7rem">' + tags + '</div>' : '') +
          (l.content ? '<button class="log__toggle" type="button">Read entry</button>' : '') +
        '</article>'
      );
    }).join('');

    wrap.querySelectorAll('.log__toggle').forEach(function (b) {
      b.addEventListener('click', function () {
        var log = this.closest('.log');
        var open = log.classList.toggle('is-open');
        this.textContent = open ? 'Collapse' : 'Read entry';
      });
    });

    if (window.ArchiveUI) window.ArchiveUI.initReveal();
  }

  function load() {
    var wrap = document.getElementById('logList');
    if (wrap) wrap.innerHTML = '<div class="skel skel-card" style="height:180px"></div><div class="skel skel-card" style="height:180px;margin-top:1.2rem"></div>';
    return D.getLogs().then(render);
  }

  function init() {
    load();
    // The first load() can run before the Supabase handshake completes, in
    // which case it falls back to the local seed. Refetch once it connects.
    D.on('ready', load);
    D.on('logs', load);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ArchiveLogs = { reload: load };
})();
