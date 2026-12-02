/* ============================================================
   THE BLACK ARCHIVE — terminal.js
   Interactive developer terminal. Commands return real data
   pulled from the same ArchiveData layer the page uses.
   ============================================================ */

(function () {
  'use strict';

  var D = window.ArchiveData;
  var terminal, body, input, history = [], hIndex = -1;

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function write(text, cls) {
    var line = document.createElement('div');
    line.className = 'term__line term__line--' + (cls || 'out');
    line.innerHTML = text;
    body.appendChild(line);
    body.scrollTop = body.scrollHeight;
  }

  function writeLines(arr) {
    arr.forEach(function (l) {
      if (typeof l === 'string') write(l, 'out');
      else write(l.t, l.c || 'out');
    });
  }

  function writeKV(label, value) {
    write('<span class="term__line--key">' + esc(label) + '</span>  ' + esc(value), 'out');
  }

  /* ---------------- COMMANDS ---------------- */
  var COMMANDS = {
    help: function () {
      write('Available commands:', 'out');
      var rows = [
        ['help', 'this list'],
        ['about', 'who is behind the archive'],
        ['projects', 'list projects in the vault'],
        ['skills', 'show the tech stack'],
        ['experience', 'professional timeline'],
        ['revenue', 'public revenue summary'],
        ['goal', 'progress toward Rp100,000,000'],
        ['music', 'current coding radio state'],
        ['contact', 'contact details'],
        ['whoami', 'your session identity'],
        ['clear', 'clear the terminal'],
        ['ls', 'list archive sections'],
        ['cat <section>', 'dump a section of the archive'],
        ['history', 'recent commands'],
        ['sudo', 'nice try'],
      ];
      rows.forEach(function (r) {
        write('  <span class="term__line--key">' + esc(r[0].padEnd(16, ' ')) + '</span>' + esc(r[1]), 'out');
      });
      write('Tip: press <span class="term__line--key">↑</span> / <span class="term__line--key">↓</span> for history, <span class="term__line--key">Tab</span> to autocomplete.', 'out');
    },

    about: function () {
      var p = D.SEED.profile;
      writeLines([
        { t: '<span class="term__line--key">Naura Khairun Nisa</span>', c: 'out' },
        { t: esc(p.role + ' · ' + p.school + ' · ' + p.major), c: 'out' },
        { t: esc(p.description), c: 'out' },
      ]);
      D.getProfile().then(function (live) {
        if (live && live.name !== p.name) {
          write('(profile loaded from Supabase)', 'err');
        }
      });
    },

    projects: function () {
      D.getProjects().then(function (list) {
        if (!list.length) { write('No projects published yet.', 'out'); return; }
        write(list.length + ' project' + (list.length === 1 ? '' : 's') + ' in the vault:', 'out');
        list.forEach(function (p, i) {
          write('  <span class="term__line--key">' + String(i + 1).padStart(2, '0') + '</span>  ' +
            esc(p.title) +
            ' <span style="opacity:.5">[' + esc(p.category) + ' · ' + esc(p.year || '') + ']</span>' +
            (p.featured ? ' <span style="opacity:.7">★</span>' : ''), 'out');
        });
        write('Open any project in the vault for full detail.', 'err');
      });
    },

    skills: function () {
      D.getSkills().then(function (groups) {
        groups.forEach(function (g) {
          write('<span class="term__line--key">' + esc(g.group) + '</span>', 'out');
          write('  ' + g.items.join(' · '), 'out');
        });
      });
    },

    experience: function () {
      D.getExperience().then(function (list) {
        list.forEach(function (e) {
          write('<span class="term__line--key">' + esc(e.year) + '</span>  ' + esc(e.role), 'out');
          write('  ' + esc(e.org) + (e.location ? ' · ' + esc(e.location) : ''), 'out');
        });
      });
    },

    revenue: function () {
      D.getMetrics().then(function (m) {
        if (!m.connected) {
          write('Revenue module is offline — Supabase is not configured.', 'err');
          write('Add your project URL and anon key in <span class="term__line--key">assets/js/config.js</span> to enable it.', 'err');
          return;
        }
        writeKV('Total revenue   ', window.ArchiveFinance.format(m.totalRevenue));
        writeKV('Monthly revenue', window.ArchiveFinance.format(m.monthlyRevenue));
        writeKV('Completed orders', String(m.totalOrders));
        writeKV('Average order  ', window.ArchiveFinance.format(m.avgOrderValue));
      });
    },

    goal: function () {
      D.getMetrics().then(function (m) {
        var target = Number(m.target || D.CFG.financialTarget);
        var total = Number(m.totalRevenue || 0);
        var pct = target > 0 ? Math.min((total / target) * 100, 100) : 0;
        write('Target: <span class="term__line--key">' + window.ArchiveFinance.format(target) + '</span>', 'out');
        write('Current: <span class="term__line--key">' + window.ArchiveFinance.format(total) + '</span>', 'out');
        write('Progress: <span class="term__line--key">' + pct.toFixed(2) + '%</span>', 'out');
        var barW = Math.round(pct / 2);
        write('[' + '#'.repeat(Math.max(0, barW)).padEnd(50, '.') + ']', 'out');
        if (!m.connected) write('(offline mode — figures reflect no connected database)', 'err');
      });
    },

    music: function () {
      var R = window.ArchiveRadio;
      if (!R) { write('Radio module not loaded.', 'err'); return; }
      var s = R.state;
      var pl = s.playlists[s.playlist];
      var t = pl && pl.tracks[s.index];
      writeKV('Playlist', pl ? pl.name : '—');
      writeKV('Track   ', t ? t.title : '—');
      writeKV('Artist  ', t ? (t.artist || '—') : '—');
      writeKV('State   ', s.playing ? 'playing' : 'paused');
    },

    contact: function () {
      var p = D.SEED.profile;
      writeKV('Email  ', p.email);
      writeKV('Phone  ', p.phone);
      writeKV('Locate ', p.location);
      writeKV('GitHub ', p.github);
      writeKV('LinkedIn', p.linkedin);
      writeKV('Social ', p.instagram + ' · ' + p.youtube);
    },

    whoami: function () {
      var p = D.SEED.profile;
      write('guest@the-black-archive:~$ ', 'out');
      write('You are a visitor. The archive is read-only unless authenticated.', 'err');
      write('Identity of the curator: <span class="term__line--key">' + esc(p.name) + '</span>', 'out');
    },

    clear: function () {
      body.innerHTML = '';
    },

    ls: function () {
      ['about', 'projects', 'money', 'obsession', 'logs', 'skills', 'contact'].forEach(function (s) {
        write('  <span class="term__line--key">' + s + '</span>', 'out');
      });
    },

    history: function () {
      if (!history.length) { write('No history yet.', 'out'); return; }
      history.forEach(function (h, i) {
        write('  ' + String(i + 1).padStart(3, ' ') + '  ' + esc(h), 'out');
      });
    },

    sudo: function () {
      write('nice try.', 'err');
      write('This incident will be logged. And probably ignored.', 'err');
    },

    exit: function () {
      write('There is no exit. There is only more building.', 'err');
    },

    hello: function () {
      write('Hello. The archive is open.', 'out');
    },

    fortune: function () {
      write('Fortune favours the builder. — build.', 'err');
    },

    cat: function (args) {
      var key = (args[0] || '').toLowerCase();
      var map = {
        about: 'about', projects: 'projects', skills: 'skills',
        experience: 'experience', contact: 'contact', revenue: 'revenue', goal: 'goal',
      };
      if (!map[key]) {
        write('cat: no such section: ' + esc(key || '(none)'), 'err');
        write('Try: about, projects, skills, experience, contact, revenue, goal', 'err');
        return;
      }
      COMMANDS[map[key]]();
    },
  };

  var HIDDEN = ['sudo', 'exit', 'hello', 'fortune'];

  function run(raw) {
    var line = raw.trim();
    if (!line) return;

    history.push(line);
    hIndex = history.length;
    write('<span class="term__line--key">' + esc(line) + '</span>', 'in');

    var parts = line.split(/\s+/);
    var cmd = parts[0].toLowerCase();
    var args = parts.slice(1);

    if (cmd === 'clear') { COMMANDS.clear(); return; }

    if (!COMMANDS[cmd]) {
      write('command not found: ' + esc(cmd), 'err');
      var near = Object.keys(COMMANDS).filter(function (c) {
        return c.indexOf(cmd[0]) === 0 || cmd.indexOf(c[0]) === 0;
      });
      if (near.length) write('did you mean: ' + near.join(', ') + '?', 'err');
      return;
    }

    COMMANDS[cmd](args);
  }

  /* ---------------- OPEN / CLOSE ---------------- */
  function open() {
    if (!terminal) return;
    terminal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    if (!body.dataset.greeted) {
      body.dataset.greeted = '1';
      write('THE BLACK ARCHIVE — interactive terminal', 'key');
      write('Type <span class="term__line--key">help</span> for the command list.', 'out');
      write('', 'out');
    }
    setTimeout(function () { input && input.focus(); }, 60);
  }

  function close() {
    if (!terminal) return;
    terminal.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function init() {
    terminal = $('terminal');
    if (!terminal) return;
    body = terminal.querySelector('.term__body');
    input = terminal.querySelector('.term__input');

    terminal.querySelector('.term__backdrop').addEventListener('click', close);
    terminal.querySelector('.term__close').addEventListener('click', close);

    // Belt and braces: a stray form submit must never reload the page.
    var form = terminal.querySelector('.term__form');
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        run(input.value);
        input.value = '';
      });
    }

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        // The input sits inside a <form>; stop the browser navigating away.
        e.preventDefault();
        var v = input.value;
        input.value = '';
        run(v);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (hIndex > 0) { hIndex--; input.value = history[hIndex]; }
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (hIndex < history.length - 1) { hIndex++; input.value = history[hIndex]; }
        else { hIndex = history.length; input.value = ''; }
      } else if (e.key === 'Tab') {
        e.preventDefault();
        var v = input.value.trim().toLowerCase();
        if (!v) return;
        var match = Object.keys(COMMANDS).filter(function (c) { return c.indexOf(v) === 0; });
        if (match.length === 1) input.value = match[0];
        else if (match.length > 1) {
          write(match.join('   '), 'out');
        }
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && terminal.classList.contains('is-open')) close();
      if (e.key === '`' && !e.target.matches('input, textarea')) {
        e.preventDefault();
        terminal.classList.contains('is-open') ? close() : open();
      }
    });

    var launcher = document.getElementById('termLauncher');
    if (launcher) launcher.addEventListener('click', open);
    var drawerLauncher = document.getElementById('termLauncherDrawer');
    if (drawerLauncher) drawerLauncher.addEventListener('click', open);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ArchiveTerminal = { open: open, close: close, run: run, commands: Object.keys(COMMANDS) };
})();
