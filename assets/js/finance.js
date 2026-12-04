/* ============================================================
   THE BLACK ARCHIVE — finance.js
   The Money Archive: the revenue journey semester by semester,
   Rp100,000,000 goal, custom SVG chart, history, milestone timeline.

   PRIVACY: this module NEVER reads the private `transactions`
   table. It reads only the public aggregate views
   (`public_metrics`, `public_revenue_periods`, `public_milestones`).
   ============================================================ */

(function () {
  'use strict';

  var D = window.ArchiveData;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var state = { metrics: null, year: 'all', semester: 'all' };

  /* ---------------- FORMATTING ---------------- */
  function rp(n) {
    var v = Number(n || 0);
    return 'Rp' + v.toLocaleString('id-ID');
  }
  function rpCompact(n) {
    var v = Number(n || 0);
    if (v >= 1000000000) return 'Rp' + (v / 1000000000).toFixed(2).replace(/\.00$/, '') + 'M';
    if (v >= 1000000) return 'Rp' + (v / 1000000).toFixed(2).replace(/\.00$/, '') + 'jt';
    if (v >= 1000) return 'Rp' + Math.round(v / 1000) + 'rb';
    return 'Rp' + v.toLocaleString('id-ID');
  }
  function rpShort(n) {
    var v = Number(n || 0);
    if (v >= 1000000) return 'Rp' + (v / 1000000).toFixed(1).replace(/\.0$/, '') + 'jt';
    if (v >= 1000) return 'Rp' + Math.round(v / 1000) + 'rb';
    return 'Rp' + v.toLocaleString('id-ID');
  }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* '2026-09-01' → 'Sep 2026' */
  function monthYear(ymd) {
    if (!ymd) return '';
    var parts = String(ymd).split('-');
    var mi = parseInt(parts[1], 10) - 1;
    return (MONTHS[mi] || '') + ' ' + (parts[0] || '');
  }

  /* The range a period covers, e.g. 'Sep 2026 – Feb 2027' */
  function periodRange(p) {
    if (!p) return '';
    var a = monthYear(p.startsOn);
    var b = monthYear(p.endsOn);
    if (!a || !b) return '';
    return a === b ? a : a + ' – ' + b;
  }

  /* 'S1–2', 'S3' — the short form used on the chart axis */
  function shortLabel(p) {
    if (!p) return '';
    if (p.semesterEnd && p.semesterEnd !== p.semester) return 'S' + p.semester + '–' + p.semesterEnd;
    return 'S' + p.semester;
  }

  /* ---------------- ANIMATED COUNTER ---------------- */
  function countUp(el, target, fmt) {
    var to = Number(target || 0);
    if (reduceMotion) { el.textContent = fmt(to); return; }
    var dur = 1400;
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(to * e);
      if (p < 1) requestAnimationFrame(step);
      else el.textContent = fmt(to);
    }
    requestAnimationFrame(step);
  }

  /* ---------------- FILTERED PERIOD SERIES ---------------- */
  function allPeriods() {
    var m = state.metrics;
    if (!m) return [];
    return (m.periods || []).slice().sort(function (a, b) {
      return (a.sortOrder || 0) - (b.sortOrder || 0);
    });
  }

  function series() {
    var rows = allPeriods();
    if (state.year !== 'all') {
      rows = rows.filter(function (r) { return r.academicYear === state.year; });
    }
    if (state.semester !== 'all') {
      rows = rows.filter(function (r) { return r.id === state.semester; });
    }
    return rows;
  }

  /* The periods that carry an amount — an upcoming period is never plotted
     as a zero, because it does not have one yet. */
  function earned() {
    return series().filter(function (r) { return r.status !== 'upcoming'; });
  }

  /* ---------------- SVG CHART ---------------- */
  function drawChart() {
    var wrap = document.getElementById('revenueChart');
    if (!wrap) return;

    var rows = earned();
    var tip = wrap.querySelector('.chart__tip');

    if (!rows.length) {
      wrap.innerHTML =
        '<div class="chart-empty">No revenue recorded yet — data appears here once a semester has been recorded.</div>';
      return;
    }

    var W = 800, H = 300;
    var padL = 62, padR = 18, padT = 18, padB = 40;
    var innerW = W - padL - padR;
    var innerH = H - padT - padB;

    var max = Math.max.apply(null, rows.map(function (r) { return r.amount; }));
    if (max <= 0) max = 1;
    // Round max up to a clean axis value
    var mag = Math.pow(10, Math.floor(Math.log(max) / Math.LN10));
    var niceMax = Math.ceil(max / mag) * mag;

    function x(i) {
      if (rows.length === 1) return padL + innerW / 2;
      return padL + (i / (rows.length - 1)) * innerW;
    }
    function y(v) { return padT + innerH - (v / niceMax) * innerH; }

    var pts = rows.map(function (r, i) { return [x(i), y(r.amount)]; });

    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');

    var area = line +
      ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (padT + innerH) +
      ' L' + pts[0][0].toFixed(1) + ' ' + (padT + innerH) + ' Z';

    // Y axis gridlines + labels
    var grid = '';
    var steps = 4;
    for (var g = 0; g <= steps; g++) {
      var gv = (niceMax / steps) * g;
      var gy = y(gv);
      grid += '<line class="chart__grid-line" x1="' + padL + '" y1="' + gy.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + gy.toFixed(1) + '"></line>';
      grid += '<text class="chart__axis-label" x="' + (padL - 10) + '" y="' + (gy + 3).toFixed(1) + '" text-anchor="end">' + rpShort(gv) + '</text>';
    }

    // X labels (thin out when crowded)
    var every = Math.ceil(rows.length / 8);
    var xlabels = '';
    rows.forEach(function (r, i) {
      if (i % every !== 0 && i !== rows.length - 1) return;
      xlabels += '<text class="chart__axis-label" x="' + x(i).toFixed(1) + '" y="' + (H - 14) + '" text-anchor="middle">' + shortLabel(r) + '</text>';
    });

    var dots = pts.map(function (p, i) {
      return '<circle class="chart__pt" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" data-i="' + i + '"></circle>';
    }).join('');

    var hits = rows.map(function (r, i) {
      // The hit zones must tile the plot area, so their width is the
      // point-to-point spacing rather than a fraction of the row count.
      var w = rows.length > 1 ? innerW / (rows.length - 1) : innerW;
      var hx = x(i) - w / 2;
      return '<rect class="chart__hit" x="' + hx.toFixed(1) + '" y="' + padT + '" width="' + w.toFixed(1) + '" height="' + innerH + '" data-i="' + i + '"></rect>';
    }).join('');

    wrap.innerHTML =
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Revenue per semester chart" preserveAspectRatio="none">' +
        '<defs>' +
          '<linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">' +
            '<stop offset="0%" stop-color="#ffffff" stop-opacity="0.14"></stop>' +
            '<stop offset="100%" stop-color="#ffffff" stop-opacity="0"></stop>' +
          '</linearGradient>' +
        '</defs>' +
        grid + xlabels +
        '<path class="chart__area" d="' + area + '"></path>' +
        '<path class="chart__line" d="' + line + '"></path>' +
        dots + hits +
      '</svg>' +
      '<div class="chart__tip"></div>';

    tip = wrap.querySelector('.chart__tip');

    // Animate the line draw
    var lineEl = wrap.querySelector('.chart__line');
    if (lineEl && !reduceMotion) {
      var len = lineEl.getTotalLength ? lineEl.getTotalLength() : 0;
      if (len) {
        lineEl.style.strokeDasharray = len;
        lineEl.style.strokeDashoffset = len;
        lineEl.style.transition = 'stroke-dashoffset 1.6s cubic-bezier(.16,1,.3,1)';
        requestAnimationFrame(function () { lineEl.style.strokeDashoffset = '0'; });
      }
    }

    // Tooltip
    wrap.querySelectorAll('.chart__hit').forEach(function (hit) {
      hit.addEventListener('mouseenter', function () {
        var i = parseInt(this.getAttribute('data-i'), 10);
        var r = rows[i];
        tip.innerHTML = r.label + ' · <b>' + rp(r.amount) + '</b>' +
          (periodRange(r) ? ' · ' + periodRange(r) : '');
        tip.style.left = ((x(i) / W) * 100) + '%';
        tip.style.top = ((y(r.amount) / H) * 100) + '%';
        tip.classList.add('is-show');
      });
      hit.addEventListener('mouseleave', function () { tip.classList.remove('is-show'); });
    });
  }

  /* ---------------- METRICS CARDS ---------------- */
  function renderMetrics() {
    var m = state.metrics;
    if (!m) return;

    var target = Number(m.target || D.CFG.financialTarget);
    var total = Number(m.totalRevenue || 0);
    var pct = target > 0 ? Math.min((total / target) * 100, 100) : 0;

    var set = function (id, val, fmt, zeroClass) {
      var el = document.getElementById(id);
      if (!el) return;
      countUp(el, val, fmt);
      el.classList.toggle('is-zero', !!zeroClass && Number(val) === 0);
    };

    set('mTotal', total, rp, true);
    set('mCurrentPeriod', Number(m.currentPeriodRevenue || 0), rp, true);
    set('mRecordedPeriods', Number(m.recordedPeriods || 0), function (v) {
      return Math.round(v).toLocaleString('id-ID');
    }, true);
    set('mAvgPeriod', Number(m.avgPeriodRevenue || 0), rp, true);

    var goalVal = document.getElementById('mGoalVal');
    if (goalVal) countUp(goalVal, pct, function (v) { return v.toFixed(2) + '%'; });

    var bar = document.getElementById('mGoalBar');
    if (bar) setTimeout(function () { bar.style.width = pct + '%'; }, 120);

    var goalTarget = document.getElementById('mGoalTarget');
    if (goalTarget) goalTarget.textContent = rp(target);

    var goalRemaining = document.getElementById('mGoalRemaining');
    if (goalRemaining) {
      var left = Math.max(target - total, 0);
      goalRemaining.textContent = left > 0 ? rp(left) + ' remaining' : 'Target reached';
    }

    var updated = document.getElementById('mUpdated');
    if (updated) {
      updated.textContent = m.updatedAt
        ? 'Last update · ' + new Date(m.updatedAt).toLocaleString('id-ID')
        : '';
    }

    /* The footers say where each number comes from. */
    var periods = allPeriods();
    var recorded = Number(m.recordedPeriods || 0);
    var upcoming = periods.filter(function (p) { return p.status === 'upcoming'; }).length;
    var current = periods.filter(function (p) { return p.label === m.currentPeriodLabel; })[0];

    var foot = function (id, text) {
      var el = document.getElementById(id);
      if (el) el.textContent = text;
    };
    foot('mTotalFoot', 'accumulated across ' + recorded + ' recorded semester' + (recorded === 1 ? '' : 's'));
    foot('mCurrentFoot', current ? current.label + ' · ' + periodRange(current) : 'no period recorded yet');
    foot('mRecordedFoot', upcoming ? 'of ' + (recorded + upcoming) + ' semesters' : 'every semester so far');
    foot('mAvgFoot', 'across ' + recorded + ' recorded semester' + (recorded === 1 ? '' : 's'));

    var note = document.getElementById('mConnectionNote');
    if (note) {
      if (m.connected) {
        var zero = Number(m.totalRevenue || 0) === 0;
        note.innerHTML = zero
          ? '<i data-lucide="radio"></i> Live — but no semester has been recorded yet, so every figure is still zero. Add one in the Control Room.'
          : '<i data-lucide="radio"></i> Live · semester records via Supabase Realtime';
        note.classList.remove('is-offline');
      } else {
        note.innerHTML = '<i data-lucide="plug-zap"></i> Supabase not connected — the archive falls back to the local semester record.';
        note.classList.add('is-offline');
      }
      if (window.lucide) window.lucide.createIcons();
    }
  }

  /* ---------------- HISTORY + MILESTONES ---------------- */
  function renderHistory() {
    var list = document.getElementById('revenueHistory');
    if (!list) return;

    var rows = series();
    if (!rows.length) {
      list.innerHTML = '<div class="empty" style="padding:2rem 1rem;"><p>No semester recorded yet.</p></div>';
      return;
    }

    /* The recorded periods read as a journey (latest first), then the
       periods that are prepared but still empty. */
    var recorded = rows.filter(function (r) { return r.status !== 'upcoming'; }).reverse();
    var upcoming = rows.filter(function (r) { return r.status === 'upcoming'; });

    var items = recorded.map(function (r) {
      return '<div class="tl-item">' +
        '<div class="tl-item__dot"></div>' +
        '<div>' +
          '<div class="tl-item__date">' + periodRange(r) + '</div>' +
          '<div class="tl-item__title">' + rp(r.amount) + '</div>' +
          '<div class="tl-item__desc">' + r.label + ' · ' + r.academicYear + '</div>' +
        '</div></div>';
    }).join('');

    items += upcoming.map(function (r) {
      return '<div class="tl-item">' +
        '<div class="tl-item__dot"></div>' +
        '<div>' +
          '<div class="tl-item__date">' + periodRange(r) + '</div>' +
          '<div class="tl-item__title">' + r.label + '</div>' +
          '<div class="tl-item__desc">Upcoming period · no revenue recorded yet</div>' +
        '</div></div>';
    }).join('');

    list.innerHTML = items;
  }

  /* Milestone ladder: the round totals the cumulative revenue actually
     crossed. Only the steps that were reached are listed — every line is
     read back from the recorded periods, nothing is assumed. */
  var MILESTONE_STEPS = [1000000, 5000000, 10000000, 25000000, 50000000, 75000000, 100000000];

  function derivedMilestones() {
    var rows = allPeriods().filter(function (r) { return r.status !== 'upcoming'; });
    var out = [];
    var cumulative = 0;
    var reached = {};
    rows.forEach(function (r) {
      cumulative += Number(r.amount || 0);
      MILESTONE_STEPS.forEach(function (step) {
        if (!reached[step] && cumulative >= step) {
          reached[step] = true;
          out.push({
            date: periodRange(r),
            title: rp(step) + ' crossed',
            description: 'Reached in ' + r.label + ' · ' + r.academicYear + ' · cumulative ' + rp(cumulative),
          });
        }
      });
    });
    return out.reverse();
  }

  function renderMilestones() {
    var list = document.getElementById('milestoneList');
    if (!list) return;
    var ms = (state.metrics && state.metrics.milestones) || [];
    if (!ms.length) ms = derivedMilestones();
    if (!ms.length) {
      list.innerHTML = '<div class="empty" style="padding:2rem 1rem;"><p>Milestones appear here as revenue accumulates.</p></div>';
      return;
    }
    list.innerHTML = ms.map(function (m) {
      var when = m.date || (m.achievedAt ? new Date(m.achievedAt).toLocaleDateString('id-ID') : '');
      return '<div class="tl-item">' +
        '<div class="tl-item__dot"></div>' +
        '<div>' +
          '<div class="tl-item__date">' + when + '</div>' +
          '<div class="tl-item__title">' + m.title + '</div>' +
          (m.description ? '<div class="tl-item__desc">' + m.description + '</div>' : '') +
          (m.amount != null ? '<div class="tl-item__desc">' + rp(m.amount) + '</div>' : '') +
        '</div></div>';
    }).join('');
  }

  /* ---------------- FILTERS ---------------- */
  function initFilters() {
    var yearSel = document.getElementById('yearFilter');
    var semSel = document.getElementById('semesterFilter');
    var m = state.metrics;
    if (!m) return;

    var periods = allPeriods();
    var years = [];
    periods.forEach(function (p) {
      if (p.academicYear && years.indexOf(p.academicYear) === -1) years.push(p.academicYear);
    });

    // Rebuild the option lists whenever the available periods change — the
    // first render can happen before Supabase data has arrived.
    var signature = periods.map(function (p) { return p.id + ':' + p.academicYear; }).join(',');
    if (yearSel && yearSel.dataset.sig !== signature) {
      yearSel.innerHTML = '<option value="all">All years</option>' +
        years.slice().reverse().map(function (y) {
          return '<option value="' + y + '">' + y + '</option>';
        }).join('');
      yearSel.dataset.sig = signature;
      if (state.year !== 'all' && years.indexOf(state.year) === -1) state.year = 'all';
      yearSel.value = state.year;
    }
    if (semSel && semSel.dataset.sig !== signature) {
      semSel.innerHTML = '<option value="all">All semesters</option>' +
        periods.map(function (p) {
          return '<option value="' + p.id + '">' + p.label + '</option>';
        }).join('');
      semSel.dataset.sig = signature;
      if (state.semester !== 'all' && !periods.some(function (p) { return p.id === state.semester; })) {
        state.semester = 'all';
      }
      semSel.value = state.semester;
    }

    if (yearSel && !yearSel.dataset.bound) {
      yearSel.dataset.bound = '1';
      yearSel.addEventListener('change', function () {
        state.year = this.value;
        if (state.year !== 'all' && semSel && state.semester !== 'all') {
          var picked = allPeriods().filter(function (p) { return p.id === state.semester; })[0];
          if (!picked || picked.academicYear !== state.year) {
            semSel.value = 'all';
            state.semester = 'all';
          }
        }
        refreshChart();
      });
    }
    if (semSel && !semSel.dataset.bound) {
      semSel.dataset.bound = '1';
      semSel.addEventListener('change', function () {
        state.semester = this.value;
        if (state.semester !== 'all' && yearSel) {
          var picked = allPeriods().filter(function (p) { return p.id === state.semester; })[0];
          if (picked && picked.academicYear) {
            yearSel.value = picked.academicYear;
            state.year = picked.academicYear;
          }
        }
        refreshChart();
      });
    }
  }

  function refreshChart() {
    drawChart();
    renderHistory();
  }

  /* ---------------- LOAD ---------------- */
  function load() {
    return D.getMetrics().then(function (m) {
      state.metrics = m;
      renderMetrics();
      initFilters();
      refreshChart();
      renderMilestones();
    });
  }

  function init() {
    var m = document.getElementById('mTotal');
    if (m) {
      ['mTotal', 'mCurrentPeriod', 'mRecordedPeriods', 'mAvgPeriod'].forEach(function (id) {
        var el = document.getElementById(id);
        if (el) el.textContent = '—';
      });
    }
    load();
    // 'ready' fires once the Supabase handshake succeeds. The first load()
    // above may have run against the local seed, so refetch the live rows.
    D.on('ready', load);
    D.on('finance', load);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ArchiveFinance = {
    reload: load,
    format: rp,
    formatShort: rpShort,
    state: state,
  };
})();
