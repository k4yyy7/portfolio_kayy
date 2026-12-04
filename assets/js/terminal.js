/* ============================================================
   THE BLACK ARCHIVE — terminal.js
   Interactive developer terminal. Commands return real data
   pulled from the same ArchiveData layer the page uses.

   The command core is mounted twice: once in the floating
   terminal window and once in the bottom panel, so every
   write() takes an optional target element.
   ============================================================ */

(function () {
  'use strict';

  var D = window.ArchiveData;
  var terminal, body, input, history = [], hIndex = -1;
  var activeSink = null;

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function sink(target) {
    return target || activeSink || body;
  }

  function write(text, cls, target) {
    var out = sink(target);
    if (!out) return;
    var line = document.createElement('div');
    line.className = 'term__line term__line--' + (cls || 'out');
    line.innerHTML = text;
    out.appendChild(line);
    out.scrollTop = out.scrollHeight;
  }

  function writeLines(arr, target) {
    arr.forEach(function (l) {
      if (typeof l === 'string') write(l, 'out', target);
      else write(l.t, l.c || 'out', target);
    });
  }

  function writeKV(label, value, target) {
    write('<span class="term__line--key">' + esc(label) + '</span>  ' + esc(value), 'out', target);
  }

  /* ---------------- COMMANDS ---------------- */
  var COMMANDS = {
    help: function (args, target) {
      write('Available commands:', 'out', target);
      var rows = [
        ['help', 'this list'],
        ['about', 'who is behind the archive'],
        ['projects', 'list projects in the vault'],
        ['skills', 'show the tech stack'],
        ['experience', 'professional timeline'],
        ['revenue', 'public revenue summary'],
        ['business', 'business archive status'],
        ['team', 'the AI squad I work with'],
        ['goal', 'progress toward Rp100,000,000'],
        ['music', 'current coding radio state'],
        ['contact', 'contact details'],
        ['date', 'current date and time'],
        ['whoami', 'your session identity'],
        ['clear', 'clear the terminal'],
        ['ls', 'list archive sections'],
        ['cat <section>', 'dump a section of the archive'],
        ['history', 'recent commands'],
        ['sudo', 'nice try'],
      ];
      rows.forEach(function (r) {
        write('  <span class="term__line--key">' + esc(r[0].padEnd(16, ' ')) + '</span>' + esc(r[1]), 'out', target);
      });
      write('Tip: press <span class="term__line--key">↑</span> / <span class="term__line--key">↓</span> for history, <span class="term__line--key">Tab</span> to autocomplete.', 'out', target);
    },

    about: function (args, target) {
      var p = D.SEED.profile;
      writeLines([
        { t: '<span class="term__line--key">Naura Khairun Nisa</span>', c: 'out' },
        { t: esc(p.role + ' · ' + p.school + ' · ' + p.major), c: 'out' },
        { t: esc(p.description), c: 'out' },
      ], target);
      D.getProfile().then(function (live) {
        if (live && live.name !== p.name) {
          write('(profile loaded from Supabase)', 'err', target);
        }
      });
    },

    projects: function (args, target) {
      var out = target;
      D.getProjects().then(function (list) {
        if (!list.length) { write('No projects published yet.', 'out', out); return; }
        write(list.length + ' project' + (list.length === 1 ? '' : 's') + ' in the vault:', 'out', out);
        list.forEach(function (p, i) {
          write('  <span class="term__line--key">' + String(i + 1).padStart(2, '0') + '</span>  ' +
            esc(p.title) +
            ' <span style="opacity:.5">[' + esc(p.category) + ' · ' + esc(p.year || '') + ']</span>' +
            (p.featured ? ' <span style="opacity:.7">★</span>' : ''), 'out', out);
        });
        write('Open any project in the vault for full detail.', 'err', out);
      });
    },

    skills: function (args, target) {
      var out = target;
      D.getSkills().then(function (groups) {
        groups.forEach(function (g) {
          write('<span class="term__line--key">' + esc(g.group) + '</span>', 'out', out);
          write('  ' + g.items.join(' · '), 'out', out);
        });
      });
    },

    experience: function (args, target) {
      var out = target;
      D.getExperience().then(function (list) {
        list.forEach(function (e) {
          write('<span class="term__line--key">' + esc(e.year) + '</span>  ' + esc(e.role), 'out', out);
          write('  ' + esc(e.org) + (e.location ? ' · ' + esc(e.location) : ''), 'out', out);
        });
      });
    },

    revenue: function (args, target) {
      var out = target;
      D.getMetrics().then(function (m) {
        if (!m.connected) {
          write('Revenue module is offline — Supabase is not configured.', 'err', out);
          write('Add your project URL and anon key in <span class="term__line--key">assets/js/config.js</span> to enable it.', 'err', out);
          return;
        }
        writeKV('Total revenue    ', window.ArchiveFinance.format(m.totalRevenue), out);
        writeKV('Current semester', window.ArchiveFinance.format(m.currentPeriodRevenue) +
          (m.currentPeriodLabel ? ' · ' + m.currentPeriodLabel : ''), out);
        writeKV('Semesters        ', String(m.recordedPeriods), out);
        writeKV('Average semester ', window.ArchiveFinance.format(m.avgPeriodRevenue), out);
      });
    },

    business: function (args, target) {
      var out = target;
      D.getMetrics().then(function (m) {
        var target_ = Number(m.target || D.CFG.financialTarget);
        write('<span class="term__line--key">CODE CODER KAYY</span>', 'out', out);
        writeKV('Brand        ', 'KAYY.DEV', out);
        writeKV('Target       ', window.ArchiveFinance.format(target_), out);
        writeKV('Realised     ', window.ArchiveFinance.format(m.totalRevenue || 0), out);
        writeKV('Semesters   ', String(m.recordedPeriods || 0), out);
        if (!m.connected) {
          write('No database is connected, so the archive falls back to the local semester record.', 'err', out);
          write('The running total is the sum of the recorded semesters — nothing is estimated.', 'err', out);
        }
      });
    },

    team: function (args, target) {
      var squad = D.SEED.aiSquad || [];
      if (!squad.length) { write('No squad entries yet.', 'out', target); return; }
      write('MY AI SQUAD — tools I work with, driven by me:', 'out', target);
      squad.forEach(function (m) {
        write('  <span class="term__line--key">' + esc(m.name) + '</span>  <span style="opacity:.55">' + esc(m.role) + '</span>', 'out', target);
      });
      write('A small team. A big vision. One human behind the keyboard.', 'err', target);
    },

    date: function (args, target) {
      var now = new Date();
      write(now.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), 'out', target);
      write(now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' · Asia/Jakarta (WIB)', 'out', target);
    },

    goal: function (args, target) {
      var out = target;
      D.getMetrics().then(function (m) {
        var goal = Number(m.target || D.CFG.financialTarget);
        var total = Number(m.totalRevenue || 0);
        var pct = goal > 0 ? Math.min((total / goal) * 100, 100) : 0;
        write('Target: <span class="term__line--key">' + window.ArchiveFinance.format(goal) + '</span>', 'out', out);
        write('Current: <span class="term__line--key">' + window.ArchiveFinance.format(total) + '</span>', 'out', out);
        write('Progress: <span class="term__line--key">' + pct.toFixed(2) + '%</span>', 'out', out);
        var barW = Math.round(pct / 2);
        write('[' + '#'.repeat(Math.max(0, barW)).padEnd(50, '.') + ']', 'out', out);
        if (!m.connected) write('(offline mode — figures reflect no connected database)', 'err', out);
      });
    },

    music: function (args, target) {
      var R = window.ArchiveRadio;
      if (!R) { write('Radio module not loaded.', 'err', target); return; }
      var s = R.getState ? R.getState() : R.state;
      var c = s.collection || null;
      var t = s.track || null;
      writeKV('Collection', c ? c.name : '—', target);
      writeKV('Track   ', t ? t.title : '—', target);
      writeKV('Artist  ', t ? (t.artist || '—') : '—', target);
      writeKV('State   ', s.status || (s.playing ? 'playing' : 'paused'), target);
    },

    contact: function (args, target) {
      var p = D.SEED.profile;
      writeKV('Email  ', p.email, target);
      writeKV('Phone  ', p.phone, target);
      writeKV('Locate ', p.location, target);
      writeKV('GitHub ', p.github, target);
      writeKV('LinkedIn', p.linkedin, target);
      writeKV('Social ', p.instagram + ' · ' + p.youtube, target);
    },

    whoami: function (args, target) {
      var p = D.SEED.profile;
      write('guest@kayy.dev:~$ ', 'out', target);
      write('You are a visitor. The workspace is read-only unless authenticated.', 'err', target);
      write('Identity of the curator: <span class="term__line--key">' + esc(p.name) + '</span>', 'out', target);
    },

    clear: function (args, target) {
      var out = sink(target);
      if (out) out.innerHTML = '';
    },

    ls: function (args, target) {
      ['about', 'projects', 'money', 'obsession', 'logs', 'skills', 'contact'].forEach(function (s) {
        write('  <span class="term__line--key">' + s + '</span>', 'out', target);
      });
    },

    history: function (args, target) {
      if (!history.length) { write('No history yet.', 'out', target); return; }
      history.forEach(function (h, i) {
        write('  ' + String(i + 1).padStart(3, ' ') + '  ' + esc(h), 'out', target);
      });
    },

    sudo: function (args, target) {
      if (args && args.length && args[0].toLowerCase() === 'hire-kayy') {
        write('Access granted.', 'out', target);
        write('Honestly? Send an email instead — it is faster than any sudo.', 'err', target);
        write('naurak688@gmail.com', 'out', target);
        return;
      }
      write('nice try.', 'err', target);
      write('This incident will be logged. And probably ignored.', 'err', target);
    },

    exit: function (args, target) {
      write('There is no exit. There is only more building.', 'err', target);
    },

    hello: function (args, target) {
      write('Hello. The workspace is open.', 'out', target);
    },

    fortune: function (args, target) {
      write('Fortune favours the builder. — build.', 'err', target);
    },

    cat: function (args, target) {
      var key = (args[0] || '').toLowerCase();
      var map = {
        about: 'about', projects: 'projects', skills: 'skills',
        experience: 'experience', contact: 'contact', revenue: 'revenue',
        goal: 'goal', business: 'business', team: 'team',
      };
      if (!map[key]) {
        write('cat: no such section: ' + esc(key || '(none)'), 'err', target);
        write('Try: about, projects, skills, experience, contact, revenue, goal, business, team', 'err', target);
        return;
      }
      COMMANDS[map[key]](args, target);
    },
  };

  var HIDDEN = ['sudo', 'exit', 'hello', 'fortune'];

  function run(raw, target) {
    var line = raw.trim();
    if (!line) return;

    var out = target || body || null;

    history.push(line);
    hIndex = history.length;
    write('<span class="term__line--key">' + esc(line) + '</span>', 'in', out);

    var parts = line.split(/\s+/);
    var cmd = parts[0].toLowerCase();
    var args = parts.slice(1);

    if (cmd === 'clear') { COMMANDS.clear(args, out); return; }

    if (!COMMANDS[cmd]) {
      write('command not found: ' + esc(cmd), 'err', out);
      var near = Object.keys(COMMANDS).filter(function (c) {
        return c.indexOf(cmd[0]) === 0 || cmd.indexOf(c[0]) === 0;
      });
      if (near.length) write('did you mean: ' + near.join(', ') + '?', 'err', out);
      return;
    }

    COMMANDS[cmd](args, out);
  }

  /* ---------------- OPEN / CLOSE ---------------- */
  function open() {
    if (!terminal) return;
    terminal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    if (!body.dataset.greeted) {
      body.dataset.greeted = '1';
      write('KAYY.DEV — workspace terminal', 'key', body);
      write('Type <span class="term__line--key">help</span> for the command list.', 'out', body);
      write('', 'out', body);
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
