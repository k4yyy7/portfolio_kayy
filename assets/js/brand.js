/* ============================================================
   THE BLACK ARCHIVE — brand.js
   Lucide no longer ships brand marks (GitHub, LinkedIn, Instagram,
   YouTube). This module swaps those placeholders for inline SVG so
   the social links still render as real icons.
   ============================================================ */

(function () {
  'use strict';

  var PATHS = {
    github:
      'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z',
    linkedin:
      'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
    instagram:
      'M12 2.163c3.204 0 3.584.016 4.85.07 3.252.148 4.771 1.691 4.919 4.919.055 1.265.069 1.645.069 4.849 0 3.205-.016 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.055-1.645.069-4.849.069-3.204 0-3.584-.016-4.849-.069-3.26-.149-4.771-1.699-4.919-4.92-.055-1.265-.069-1.645-.069-4.849 0-3.204.016-3.583.069-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 2.16c3.203 0 3.585.016 4.85.07 3.252.148 4.771 1.691 4.919 4.919.055 1.265.07 1.645.07 4.849 0 3.204-.016 3.584-.07 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.055-1.645.07-4.849.07-3.204 0-3.584-.016-4.85-.07-3.26-.149-4.771-1.699-4.919-4.92-.055-1.265-.07-1.644-.07-4.849 0-3.204.016-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.07 4.849-.07zm0 3.678a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm7.846-10.405a1.441 1.441 0 01-2.88 0 1.44 1.44 0 012.88 0z',
    youtube:
      'M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
  };

  var VIEWBOX = {
    github: '0 0 16 16',
    linkedin: '0 0 24 24',
    instagram: '0 0 24 24',
    youtube: '0 0 24 24',
  };

  function svg(name) {
    return (
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + VIEWBOX[name] + '" fill="currentColor" ' +
      'width="24" height="24" aria-hidden="true" focusable="false">' +
      '<path d="' + PATHS[name] + '"></path></svg>'
    );
  }

  function apply(root) {
    var scope = root || document;
    var list = scope.querySelectorAll('[data-lucide]');
    Array.prototype.forEach.call(list, function (el) {
      var name = el.getAttribute('data-lucide');
      if (!PATHS[name]) return;
      // Replace the placeholder outright so lucide never sees an unknown name
      // and never logs a warning for it.
      var holder = document.createElement('span');
      holder.setAttribute('data-brand', name);
      holder.style.display = 'contents';
      holder.innerHTML = svg(name);
      el.parentNode.replaceChild(holder, el);
    });
  }

  // Wrap lucide.createIcons so dynamic content gets brand icons too.
  function hook() {
    if (!window.lucide || !window.lucide.createIcons) return;
    var original = window.lucide.createIcons;
    window.lucide.createIcons = function (opts) {
      apply(opts && opts.root ? opts.root : document);
      return original.apply(window.lucide, arguments);
    };
    apply(document);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook);
  else hook();

  window.ArchiveBrand = { apply: apply };
})();
