/* ============================================================
   THE BLACK ARCHIVE — admin.js
   Private Control Room.
   Auth guard + CRUD for projects, transactions, music, logs,
   profile and settings.
   ============================================================ */

(function () {
  'use strict';

  var CFG = window.ARCHIVE_CONFIG;
  var sb = null;
  var session = null;
  var isAdmin = false;

  var state = {
    view: 'dashboard',
    projects: [],
    transactions: [],
    periods: [],
    sources: [],
    metrics: null,
    logs: [],
    playlists: [],
    tracks: [],
    skills: [],
    experience: [],
    profile: null,
    settings: null,
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(msg, kind) {
    var stack = $('toastStack');
    if (!stack) return;
    var t = document.createElement('div');
    t.className = 'toast toast--' + (kind || 'ok');
    t.textContent = msg;
    stack.appendChild(t);
    setTimeout(function () { t.classList.add('is-out'); setTimeout(function () { t.remove(); }, 400); }, 3600);
  }
  function rp(n) { return 'Rp' + Number(n || 0).toLocaleString('id-ID'); }

  /* ==========================================================
     AUTH
     ========================================================== */
  function client() {
    if (sb) return sb;
    if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) return null;
    if (!window.supabase) return null;
    sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
    return sb;
  }

  function guard() {
    var c = client();
    if (!c) {
      document.body.innerHTML =
        '<div class="admin-login"><div class="admin-login__card">' +
        '<h1 class="admin-login__title">Supabase not configured</h1>' +
        '<p class="admin-login__sub">Add your project URL and anon key in <code>assets/js/config.js</code>, ' +
        'then run the SQL migrations in <code>supabase/migrations/</code>.</p>' +
        '<a class="btn btn--block" href="login.html">Back to login</a></div></div>';
      return;
    }

    c.auth.getSession().then(function (r) {
      session = r.data && r.data.session;
      if (!session) {
        window.location.replace('login.html');
        return;
      }
      c.from('profiles').select('is_admin, email, full_name').eq('id', session.user.id).maybeSingle()
        .then(function (res) {
          isAdmin = !!(res.data && res.data.is_admin);
          if (!isAdmin) {
            document.body.innerHTML =
              '<div class="admin-login"><div class="admin-login__card">' +
              '<h1 class="admin-login__title">Access denied</h1>' +
              '<p class="admin-login__sub">This account is signed in but has no admin role. ' +
              'Run <code>supabase/migrations/002_admin_setup.sql</code> to grant it.</p>' +
              '<a class="btn btn--block" href="login.html">Back to login</a></div></div>';
            return;
          }
          var em = $('adminEmail');
          if (em) em.textContent = (res.data.email || session.user.email || '');
          boot();
        });
    });
  }

  /* ==========================================================
     LOADERS
     ========================================================== */
  function loadAll() {
    var c = client();
    return Promise.all([
      c.from('projects').select('*').order('created_at', { ascending: false }),
      c.from('transactions').select('*').order('transaction_date', { ascending: false }),
      c.from('public_metrics').select('*').limit(1),
      c.from('builder_logs').select('*').order('created_at', { ascending: false }),
      c.from('playlists').select('*').order('position'),
      c.from('tracks').select('*').order('position'),
      c.from('skills').select('*').order('position'),
      c.from('experience').select('*').order('sort_order'),
      c.from('profiles').select('*').eq('id', session.user.id).maybeSingle(),
      c.from('site_settings').select('*').limit(1),
      c.from('revenue_periods').select('*').order('sort_order'),
      c.from('revenue_sources').select('*').order('sort_order'),
    ]).then(function (r) {
      state.projects = r[0].data || [];
      state.transactions = r[1].data || [];
      state.metrics = (r[2].data && r[2].data[0]) || null;
      state.logs = r[3].data || [];
      state.playlists = r[4].data || [];
      state.tracks = r[5].data || [];
      state.skills = r[6].data || [];
      state.experience = r[7].data || [];
      state.profile = (r[8].data && r[8].data[0]) || null;
      state.settings = (r[9].data && r[9].data[0]) || null;
      state.periods = r[10].data || [];
      state.sources = r[11].data || [];
      var err = r.find(function (x) { return x.error; });
      if (err) console.warn('[admin] load error:', err.error.message);
    });
  }

  /* ---------------- SEMESTER FIGURES ----------------
     The public archive sums the recorded periods, so the Control Room
     shows the same numbers. Until migration 007 has been applied the
     seeded record is shown read-only. */
  function periodRows() {
    if (state.periods.length) return { rows: state.periods, live: true };
    var seed = (window.ArchiveData && window.ArchiveData.SEED && window.ArchiveData.SEED.revenuePeriods) || [];
    return {
      live: false,
      rows: seed.map(function (p) {
        return {
          id: p.id, semester: p.semester, semester_end: p.semesterEnd,
          academic_year: p.academicYear, label: p.label, starts_on: p.startsOn,
          ends_on: p.endsOn, status: p.status, amount: p.amount, sort_order: p.sortOrder,
        };
      }),
    };
  }
  function recordedPeriods() {
    return periodRows().rows.filter(function (p) { return p.status !== 'upcoming'; });
  }
  function periodTotal() {
    return recordedPeriods().reduce(function (sum, p) { return sum + Number(p.amount || 0); }, 0);
  }
  function semestersCovered() {
    return recordedPeriods().reduce(function (sum, p) {
      return sum + Math.max(1, Number(p.semester_end || p.semester || 1) - Number(p.semester || 1) + 1);
    }, 0);
  }
  function currentPeriod() {
    var today = new Date().toISOString().slice(0, 10);
    var found = recordedPeriods().filter(function (p) {
      return p.starts_on && p.ends_on && today >= p.starts_on && today <= p.ends_on;
    })[0];
    if (found) return found;
    var list = recordedPeriods().slice().sort(function (a, b) {
      return String(b.ends_on).localeCompare(String(a.ends_on));
    });
    return list[0] || null;
  }
  function sourceTotal() {
    var rows = state.sources.length ? state.sources : ((window.ArchiveData && window.ArchiveData.SEED && window.ArchiveData.SEED.revenueSources) || []);
    return rows.reduce(function (sum, s) { return sum + Number(s.amount || 0); }, 0);
  }

  /* ==========================================================
     VIEWS
     ========================================================== */
  var VIEWS = {};

  VIEWS.dashboard = {
    title: 'Dashboard',
    sub: 'Live overview of the archive',
    render: function () {
      var m = state.metrics || { target: CFG.financialTarget };
      var target = Number(m.target || CFG.financialTarget);
      var total = periodTotal();
      var current = currentPeriod();
      var semesters = semestersCovered();
      var avg = semesters > 0 ? Math.round(total / semesters) : 0;
      var pct = target > 0 ? Math.min((total / target) * 100, 100) : 0;

      var pubCount = state.projects.filter(function (p) { return p.visibility !== 'private'; }).length;
      var privCount = state.projects.length - pubCount;

      var recent = state.transactions.slice(0, 6).map(function (t) {
        return '<tr>' +
          '<td class="admin-mono">' + esc(t.reference) + '</td>' +
          '<td>' + esc(t.client_name || '—') + '</td>' +
          '<td class="admin-mono">' + rp(t.amount) + '</td>' +
          '<td><span class="admin-chip admin-chip--' + esc(t.payment_status) + '">' + esc(t.payment_status) + '</span></td>' +
          '<td class="admin-mono">' + esc(String(t.transaction_date).slice(0, 10)) + '</td>' +
          '</tr>';
      }).join('') || '<tr><td colspan="5" class="admin-empty">No transactions yet.</td></tr>';

      return (
        '<div class="admin-stats">' +
          statBox('Total Revenue', rp(total)) +
          statBox('Current Semester', rp(current ? current.amount : 0)) +
          statBox('Semesters Recorded', String(semesters)) +
          statBox('Average per Semester', rp(avg)) +
        '</div>' +

        '<div class="admin-panel" style="margin-top:1.2rem">' +
          '<div class="admin-panel__head"><h3>Goal Progress</h3>' +
          '<span class="admin-mono dim">' + rp(total) + ' / ' + rp(target) + '</span></div>' +
          '<div class="money__bar"><div class="money__bar-fill" style="width:' + pct + '%"></div></div>' +
          '<div class="money__goal-foot"><span>' + pct.toFixed(2) + '% complete</span>' +
          '<span>' + rp(Math.max(target - total, 0)) + ' remaining</span></div>' +
        '</div>' +

        '<div class="admin-cols" style="margin-top:1.2rem">' +
          '<div class="admin-panel">' +
            '<div class="admin-panel__head"><h3>Recent Transactions</h3>' +
            '<button class="btn btn--sm" data-goto="finance">Open Finance</button></div>' +
            '<div class="admin-table-wrap"><table class="admin-table">' +
            '<thead><tr><th>Ref</th><th>Client</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead>' +
            '<tbody>' + recent + '</tbody></table></div>' +
          '</div>' +
          '<div class="admin-panel">' +
            '<div class="admin-panel__head"><h3>Activity</h3></div>' +
            '<div class="admin-activity">' +
              '<div class="admin-act"><span class="admin-act__dot"></span>' +
                '<div><strong>' + state.projects.length + '</strong> project' + (state.projects.length === 1 ? '' : 's') +
                ' · <strong>' + pubCount + '</strong> public, <strong>' + privCount + '</strong> private</div></div>' +
              '<div class="admin-act"><span class="admin-act__dot"></span>' +
                '<div><strong>' + state.logs.length + '</strong> builder log entr' + (state.logs.length === 1 ? 'y' : 'ies') + '</div></div>' +
              '<div class="admin-act"><span class="admin-act__dot"></span>' +
                '<div><strong>' + state.playlists.length + '</strong> playlist' + (state.playlists.length === 1 ? '' : 's') + ' · <strong>' +
                state.tracks.length + '</strong> track' + (state.tracks.length === 1 ? '' : 's') + '</div></div>' +
              '<div class="admin-act"><span class="admin-act__dot"></span>' +
                '<div>Last metric update: <span class="admin-mono">' +
                (state.metrics && state.metrics.updated_at ? new Date(state.metrics.updated_at).toLocaleString('id-ID') : '—') + '</span></div></div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    },
  };

  function statBox(label, value) {
    return '<div class="admin-stat"><div class="metric__label">' + esc(label) + '</div>' +
      '<div class="admin-stat__val">' + esc(value) + '</div></div>';
  }

  /* ---------------- PROJECTS ---------------- */
  VIEWS.projects = {
    title: 'Project Management',
    sub: 'Add, edit, and publish projects in the vault',
    render: function () {
      var rows = state.projects.map(function (p) {
        return '<tr>' +
          '<td>' + esc(p.title) +
            (p.featured ? ' <span class="admin-chip admin-chip--feat">Featured</span>' : '') + '</td>' +
          '<td class="admin-mono">' + esc(p.category) + '</td>' +
          '<td class="admin-mono">' + esc(p.year || '—') + '</td>' +
          '<td><span class="admin-chip admin-chip--' + (p.visibility === 'public' ? 'completed' : 'pending') + '">' + esc(p.visibility) + '</span></td>' +
          '<td class="admin-actions">' +
            '<button class="admin-icon-btn" data-edit-project="' + esc(p.id) + '" title="Edit"><i data-lucide="pencil"></i></button>' +
            '<button class="admin-icon-btn admin-icon-btn--danger" data-del-project="' + esc(p.id) + '" title="Delete"><i data-lucide="trash-2"></i></button>' +
          '</td></tr>';
      }).join('') || '<tr><td colspan="5" class="admin-empty">No projects yet.</td></tr>';

      return (
        '<div class="admin-panel__head" style="margin-bottom:1rem">' +
          '<h3>Projects</h3>' +
          '<button class="btn btn--solid btn--sm" id="addProject"><i data-lucide="plus"></i> Add Project</button>' +
        '</div>' +
        '<div class="admin-panel"><div class="admin-table-wrap"><table class="admin-table">' +
        '<thead><tr><th>Title</th><th>Category</th><th>Year</th><th>Visibility</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div></div>'
      );
    },
    mount: function () {
      var add = $('addProject');
      if (add) add.addEventListener('click', function () { openProject(null); });
      bindProjectRows();
    },
  };

  function bindProjectRows() {
    document.querySelectorAll('[data-edit-project]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = state.projects.find(function (x) { return x.id === b.getAttribute('data-edit-project'); });
        openProject(p);
      });
    });
    document.querySelectorAll('[data-del-project]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = state.projects.find(function (x) { return x.id === b.getAttribute('data-del-project'); });
        if (!p) return;
        if (!confirm('Delete "' + p.title + '"? This cannot be undone.')) return;
        client().from('projects').delete().eq('id', p.id).then(function (res) {
          if (res.error) { toast(res.error.message, 'error'); return; }
          toast('Project deleted', 'ok');
          refresh();
        });
      });
    });
  }

  function openProject(p) {
    var isNew = !p;
    var v = p || {
      title: '', slug: '', category: 'personal', description: '', problem: '', solution: '',
      contribution: '', technologies: [], thumbnail_url: '', github_url: '', demo_url: '',
      status: '', year: String(new Date().getFullYear()), featured: false, visibility: 'public',
    };

    openModal(isNew ? 'New Project' : 'Edit Project',
      '<form id="projectForm" class="admin-form">' +
        fInput('title', 'Title', v.title, true) +
        fInput('slug', 'Slug (url-safe)', v.slug, true, 'daily-safety-report-system') +
        fSelect('category', 'Category', v.category, [
          ['academic', 'Academic'], ['personal', 'Personal'], ['client', 'Client'],
          ['business', 'Business'], ['experiment', 'Experiments'],
        ]) +
        fInput('year', 'Year', v.year) +
        fInput('status', 'Status', v.status, false, 'Live') +
        fTextarea('description', 'Description', v.description) +
        fTextarea('problem', 'The Problem', v.problem) +
        fTextarea('solution', 'The Solution', v.solution) +
        fTextarea('contribution', 'My Contribution', v.contribution) +
        fInput('technologies', 'Technologies (comma separated)', (v.technologies || []).join(', ')) +
        fUpload('thumbnail_url', 'Thumbnail', v.thumbnail_url, 'project-images') +
        fInput('gallery', 'Gallery (comma separated URLs)', (v.gallery || []).join(', ')) +
        fInput('github_url', 'GitHub URL', v.github_url) +
        fInput('demo_url', 'Demo URL', v.demo_url) +
        fCheckbox('featured', 'Featured project', v.featured) +
        fSelect('visibility', 'Visibility', v.visibility, [['public', 'Public'], ['private', 'Private']]) +
        '<button class="btn btn--solid btn--block" type="submit">' + (isNew ? 'Create Project' : 'Save Changes') + '</button>' +
      '</form>'
    );

    var form = $('projectForm');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = readForm(form);
      var payload = {
        title: data.title,
        slug: (data.slug || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        category: data.category,
        description: data.description,
        problem: data.problem,
        solution: data.solution,
        contribution: data.contribution,
        technologies: splitList(data.technologies),
        thumbnail_url: data.thumbnail_url,
        gallery: splitList(data.gallery),
        github_url: data.github_url,
        demo_url: data.demo_url,
        status: data.status,
        year: data.year,
        featured: !!data.featured,
        visibility: data.visibility,
      };
      if (!payload.title || !payload.slug) { toast('Title and slug are required', 'error'); return; }

      var q = isNew
        ? client().from('projects').insert(payload)
        : client().from('projects').update(payload).eq('id', p.id);

      q.then(function (res) {
        if (res.error) { toast(res.error.message, 'error'); return; }
        closeModal();
        toast(isNew ? 'Project created' : 'Project saved', 'ok');
        refresh();
      });
    });
  }

  /* ---------------- FINANCE ---------------- */
  VIEWS.finance = {
    title: 'Financial Management',
    sub: 'Semester revenue records — the public archive sums these periods',
    render: function () {
      var pr = periodRows();
      var periods = pr.rows;
      var total = periodTotal();
      var current = currentPeriod();
      var semesters = semestersCovered();
      var avg = semesters > 0 ? Math.round(total / semesters) : 0;
      var srcTotal = sourceTotal();

      var periodRowsHtml = periods.map(function (p) {
        return '<tr>' +
          '<td class="admin-mono">S' + p.semester + (Number(p.semester_end) !== Number(p.semester) ? '–' + p.semester_end : '') + '</td>' +
          '<td class="admin-mono">' + esc(p.academic_year || '') + '</td>' +
          '<td>' + esc(p.label || '') + '</td>' +
          '<td class="admin-mono">' + esc(String(p.starts_on || '').slice(0, 10)) + ' → ' + esc(String(p.ends_on || '').slice(0, 10)) + '</td>' +
          '<td><span class="admin-chip admin-chip--' + (p.status === 'upcoming' ? 'pending' : 'completed') + '">' + esc(p.status) + '</span></td>' +
          '<td class="admin-mono">' + (p.status === 'upcoming' ? '—' : rp(p.amount)) + '</td>' +
          '<td class="admin-actions">' +
            (pr.live ? '<button class="admin-icon-btn" data-edit-period="' + esc(p.id) + '" title="Edit"><i data-lucide="pencil"></i></button>' +
              '<button class="admin-icon-btn admin-icon-btn--danger" data-del-period="' + esc(p.id) + '" title="Delete"><i data-lucide="trash-2"></i></button>' : '') +
          '</td></tr>';
      }).join('') || '<tr><td colspan="7" class="admin-empty">No semester records yet.</td></tr>';

      var sourceRows = (state.sources.length ? state.sources : ((window.ArchiveData && window.ArchiveData.SEED && window.ArchiveData.SEED.revenueSources) || []))
        .map(function (s) {
          return '<tr>' +
            '<td>' + esc(s.name || '') + '</td>' +
            '<td class="admin-mono">' + esc(s.category || 'other') + '</td>' +
            '<td class="admin-mono">' + rp(s.amount) + '</td>' +
            '<td class="admin-actions">' +
              (state.sources.length ? '<button class="admin-icon-btn" data-edit-source="' + esc(s.id) + '" title="Edit"><i data-lucide="pencil"></i></button>' +
                '<button class="admin-icon-btn admin-icon-btn--danger" data-del-source="' + esc(s.id) + '" title="Delete"><i data-lucide="trash-2"></i></button>' : '') +
            '</td></tr>';
        }).join('') || '<tr><td colspan="4" class="admin-empty">No income sources yet.</td></tr>';

      var rows = state.transactions.map(function (t) {
        return '<tr>' +
          '<td class="admin-mono">' + esc(t.reference) + '</td>' +
          '<td>' + esc(t.client_name || '—') + '</td>' +
          '<td class="admin-mono">' + rp(t.amount) + '</td>' +
          '<td class="admin-mono">' + esc(t.transaction_type) + '</td>' +
          '<td><span class="admin-chip admin-chip--' + esc(t.payment_status) + '">' + esc(t.payment_status) + '</span></td>' +
          '<td class="admin-mono">' + esc(String(t.transaction_date).slice(0, 10)) + '</td>' +
          '<td class="admin-actions">' +
            '<button class="admin-icon-btn" data-edit-tx="' + esc(t.id) + '" title="Edit"><i data-lucide="pencil"></i></button>' +
            '<button class="admin-icon-btn admin-icon-btn--danger" data-del-tx="' + esc(t.id) + '" title="Delete"><i data-lucide="trash-2"></i></button>' +
          '</td></tr>';
      }).join('') || '<tr><td colspan="7" class="admin-empty">No transactions yet. Add your first completed order to start the archive.</td></tr>';

      var ledgerTotal = state.transactions.reduce(function (sum, t) { return sum + Number(t.amount || 0); }, 0);

      return (
        '<div class="admin-stats">' +
          statBox('Total Revenue', rp(total)) +
          statBox('Current Semester', rp(current ? current.amount : 0)) +
          statBox('Semesters Recorded', String(semesters)) +
          statBox('Average per Semester', rp(avg)) +
        '</div>' +

        '<div class="state-note" style="margin-top:1rem">' +
          '<i data-lucide="info"></i> The public archive sums the semester records below — the total is ' +
          rp(total) + ' across ' + semesters + ' recorded semesters. A period that has no income yet is marked ' +
          '<strong>upcoming</strong> and is never published as a zero.</div>' +

        (pr.live ? '' : '<div class="state-note" style="margin-top:1rem">' +
          '<i data-lucide="alert-triangle"></i> The semester records are read-only until ' +
          '<code>supabase/migrations/007_revenue_periods.sql</code> has been applied. The seeded figures are shown meanwhile.</div>') +

        '<div class="admin-panel__head" style="margin-top:1.4rem">' +
          '<h3>Semester Records</h3>' +
          (pr.live ? '<button class="btn btn--solid btn--sm" id="addPeriod"><i data-lucide="plus"></i> Add Semester</button>' : '') +
        '</div>' +
        '<div class="admin-panel"><div class="admin-table-wrap"><table class="admin-table">' +
        '<thead><tr><th>Semester</th><th>Year</th><th>Label</th><th>Period</th><th>Status</th><th>Amount</th><th></th></tr></thead>' +
        '<tbody>' + periodRowsHtml + '</tbody></table></div></div>' +

        '<div class="admin-panel__head" style="margin-top:1.4rem">' +
          '<h3>Income Composition</h3>' +
          (state.sources.length ? '<button class="btn btn--solid btn--sm" id="addSource"><i data-lucide="plus"></i> Add Source</button>' : '') +
        '</div>' +
        '<div class="admin-panel"><div class="admin-table-wrap"><table class="admin-table">' +
        '<thead><tr><th>Source</th><th>Kind</th><th>Amount</th><th></th></tr></thead>' +
        '<tbody>' + sourceRows + '</tbody></table></div></div>' +
        '<div class="state-note" style="margin-top:.6rem">' +
          '<i data-lucide="info"></i> The composition describes the same money as the semester records — it is not extra income. ' +
          'Right now the sources add up to ' + rp(srcTotal) + ' against a total of ' + rp(total) + '.' +
          ' The split is not attributed to a semester, because there is no supporting information for it.</div>' +

        '<div class="admin-panel__head" style="margin-top:1.4rem">' +
          '<h3>Private Transaction Ledger</h3>' +
          '<button class="btn btn--solid btn--sm" id="addTx"><i data-lucide="plus"></i> Add Transaction</button>' +
        '</div>' +
        '<div class="admin-panel"><div class="admin-table-wrap"><table class="admin-table">' +
        '<thead><tr><th>Reference</th><th>Client</th><th>Amount</th><th>Type</th><th>Status</th><th>Date</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div></div>' +
        '<div class="state-note" style="margin-top:.6rem">' +
          '<i data-lucide="shield"></i> These records are private and hold ' + rp(ledgerTotal) + ' in order detail. ' +
          'The public site never reads them — it only ever shows the semester totals above.</div>'
      );
    },
    mount: function () {
      var add = $('addTx');
      if (add) add.addEventListener('click', function () { openTx(null); });
      document.querySelectorAll('[data-edit-tx]').forEach(function (b) {
        b.addEventListener('click', function () {
          openTx(state.transactions.find(function (x) { return x.id === b.getAttribute('data-edit-tx'); }));
        });
      });
      document.querySelectorAll('[data-del-tx]').forEach(function (b) {
        b.addEventListener('click', function () {
          var t = state.transactions.find(function (x) { return x.id === b.getAttribute('data-del-tx'); });
          if (!t) return;
          if (!confirm('Delete transaction ' + t.reference + '?')) return;
          client().from('transactions').delete().eq('id', t.id).then(function (res) {
            if (res.error) { toast(res.error.message, 'error'); return; }
            toast('Transaction deleted', 'ok');
            refresh();
          });
        });
      });

      var addPeriod = $('addPeriod');
      if (addPeriod) addPeriod.addEventListener('click', function () { openPeriod(null); });
      document.querySelectorAll('[data-edit-period]').forEach(function (b) {
        b.addEventListener('click', function () {
          openPeriod(state.periods.find(function (x) { return x.id === b.getAttribute('data-edit-period'); }));
        });
      });
      document.querySelectorAll('[data-del-period]').forEach(function (b) {
        b.addEventListener('click', function () {
          var p = state.periods.find(function (x) { return x.id === b.getAttribute('data-del-period'); });
          if (!p) return;
          if (!confirm('Delete ' + p.label + '? The public total is recalculated.')) return;
          client().from('revenue_periods').delete().eq('id', p.id).then(function (res) {
            if (res.error) { toast(res.error.message, 'error'); return; }
            toast('Semester deleted', 'ok');
            refresh();
          });
        });
      });

      var addSource = $('addSource');
      if (addSource) addSource.addEventListener('click', function () { openSource(null); });
      document.querySelectorAll('[data-edit-source]').forEach(function (b) {
        b.addEventListener('click', function () {
          openSource(state.sources.find(function (x) { return x.id === b.getAttribute('data-edit-source'); }));
        });
      });
      document.querySelectorAll('[data-del-source]').forEach(function (b) {
        b.addEventListener('click', function () {
          var s = state.sources.find(function (x) { return x.id === b.getAttribute('data-del-source'); });
          if (!s) return;
          if (!confirm('Delete "' + s.name + '"?')) return;
          client().from('revenue_sources').delete().eq('id', s.id).then(function (res) {
            if (res.error) { toast(res.error.message, 'error'); return; }
            toast('Source deleted', 'ok');
            refresh();
          });
        });
      });
    },
  };

  /* ---------------- SEMESTER PERIODS ---------------- */
  function openPeriod(p) {
    var isNew = !p;
    var next = state.periods.length ? Math.max.apply(null, state.periods.map(function (x) { return Number(x.semester || 0); })) + 1 : 1;
    var v = p || {
      semester: next, semester_end: next, academic_year: '', label: '',
      starts_on: '', ends_on: '', status: 'upcoming', amount: '', sort_order: state.periods.length + 1,
    };
    if (!v.label) {
      v.label = Number(v.semester_end) !== Number(v.semester)
        ? 'Semester ' + v.semester + '–' + v.semester_end
        : 'Semester ' + v.semester;
    }

    openModal(isNew ? 'New Semester' : 'Edit Semester',
      '<form id="periodForm" class="admin-form">' +
        fInput('semester', 'Semester number', v.semester, true, '5', 'number') +
        fInput('semester_end', 'Last semester covered', v.semester_end, true, '5', 'number') +
        fInput('academic_year', 'Academic year', v.academic_year, true, '2026/2027') +
        fInput('label', 'Label', v.label, true, 'Semester 5') +
        fInput('starts_on', 'Starts on', String(v.starts_on || '').slice(0, 10), true, '', 'date') +
        fInput('ends_on', 'Ends on', String(v.ends_on || '').slice(0, 10), true, '', 'date') +
        fSelect('status', 'Status', v.status, [
          ['recorded', 'Recorded — has an amount'], ['upcoming', 'Upcoming — no amount yet'],
        ]) +
        fInput('amount', 'Amount recorded in this semester (Rupiah)', v.amount, true, '0', 'number') +
        fInput('sort_order', 'Order', v.sort_order, false, '1', 'number') +
        '<div class="state-note"><i data-lucide="info"></i> The public total is the sum of every recorded period. ' +
        'Mark a period as <strong>upcoming</strong> while it has no income — it is then prepared without a fictional figure.</div>' +
        '<button class="btn btn--solid btn--block" type="submit">' + (isNew ? 'Add Semester' : 'Save Changes') + '</button>' +
      '</form>'
    );

    $('periodForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var d = readForm($('periodForm'));
      var semester = Math.max(1, Math.round(Number(d.semester) || 1));
      var semesterEnd = Math.max(semester, Math.round(Number(d.semester_end) || semester));
      var payload = {
        semester: semester,
        semester_end: semesterEnd,
        academic_year: d.academic_year,
        label: d.label,
        starts_on: d.starts_on,
        ends_on: d.ends_on,
        status: d.status,
        amount: Math.max(0, Math.round(Number(d.amount) || 0)),
        sort_order: Math.round(Number(d.sort_order) || 0),
      };
      if (!payload.academic_year || !payload.starts_on || !payload.ends_on) {
        toast('Academic year and both dates are required', 'error');
        return;
      }
      if (payload.ends_on < payload.starts_on) {
        toast('The period must end after it starts', 'error');
        return;
      }

      var q = isNew
        ? client().from('revenue_periods').insert(payload)
        : client().from('revenue_periods').update(payload).eq('id', p.id);

      q.then(function (res) {
        if (res.error) { toast(res.error.message, 'error'); return; }
        closeModal();
        toast(isNew ? 'Semester added — the public total is recalculated' : 'Semester saved', 'ok');
        refresh();
      });
    });
  }

  /* ---------------- INCOME COMPOSITION ---------------- */
  function openSource(s) {
    var isNew = !s;
    var v = s || { name: '', category: 'coding', amount: '', sort_order: state.sources.length + 1 };

    openModal(isNew ? 'New Income Source' : 'Edit Income Source',
      '<form id="sourceForm" class="admin-form">' +
        fInput('name', 'Source', v.name, true, 'Pure coding — website packages') +
        fSelect('category', 'Kind', v.category, [
          ['coding', 'Pure coding'], ['other', 'Other work (internship, school work, freelance)'],
        ]) +
        fInput('amount', 'Amount (Rupiah)', v.amount, true, '35000000', 'number') +
        fInput('sort_order', 'Order', v.sort_order, false, '1', 'number') +
        '<div class="state-note"><i data-lucide="info"></i> The composition describes the money that is already counted ' +
        'in the semester records. It is not extra income, and it is deliberately not attributed to a semester.</div>' +
        '<button class="btn btn--solid btn--block" type="submit">' + (isNew ? 'Add Source' : 'Save Changes') + '</button>' +
      '</form>'
    );

    $('sourceForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var d = readForm($('sourceForm'));
      var payload = {
        name: d.name,
        category: d.category,
        amount: Math.max(0, Math.round(Number(d.amount) || 0)),
        sort_order: Math.round(Number(d.sort_order) || 0),
      };
      if (!payload.name) { toast('A source name is required', 'error'); return; }

      var q = isNew
        ? client().from('revenue_sources').insert(payload)
        : client().from('revenue_sources').update(payload).eq('id', s.id);

      q.then(function (res) {
        if (res.error) { toast(res.error.message, 'error'); return; }
        closeModal();
        toast(isNew ? 'Source added' : 'Source saved', 'ok');
        refresh();
      });
    });
  }

  function openTx(t) {
    var isNew = !t;
    var v = t || {
      reference: '', client_name: '', client_phone: '', client_email: '', amount: '',
      transaction_type: 'full_payment', payment_status: 'completed',
      transaction_date: new Date().toISOString().slice(0, 10), notes: '',
    };

    openModal(isNew ? 'New Transaction' : 'Edit Transaction',
      '<form id="txForm" class="admin-form">' +
        fInput('reference', 'Internal reference (unique)', v.reference, true, 'INV-2026-001') +
        fInput('client_name', 'Client name (private)', v.client_name) +
        fInput('client_phone', 'Client phone (private)', v.client_phone) +
        fInput('client_email', 'Client email (private)', v.client_email) +
        fInput('amount', 'Amount (Rupiah)', v.amount, true, '1500000', 'number') +
        fSelect('transaction_type', 'Transaction type', v.transaction_type, [
          ['full_payment', 'Full Payment'], ['down_payment', 'Down Payment'],
          ['remaining_payment', 'Remaining Payment'], ['refund', 'Refund'], ['adjustment', 'Adjustment'],
        ]) +
        fSelect('payment_status', 'Payment status', v.payment_status, [
          ['pending', 'Pending'], ['completed', 'Completed'],
          ['cancelled', 'Cancelled'], ['refunded', 'Refunded'],
        ]) +
        fInput('transaction_date', 'Date', String(v.transaction_date).slice(0, 10), true, '', 'date') +
        fTextarea('notes', 'Private notes', v.notes) +
        '<div class="state-note"><i data-lucide="info"></i> Only <strong>completed</strong> transactions count as revenue. ' +
        'Refunds reduce the total. Pending and cancelled rows are excluded automatically.</div>' +
        '<button class="btn btn--solid btn--block" type="submit">' + (isNew ? 'Add Transaction' : 'Save Changes') + '</button>' +
      '</form>'
    );

    $('txForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var data = readForm($('txForm'));
      var payload = {
        reference: data.reference,
        client_name: data.client_name,
        client_phone: data.client_phone,
        client_email: data.client_email,
        amount: Math.max(0, Math.round(Number(data.amount) || 0)),
        transaction_type: data.transaction_type,
        payment_status: data.payment_status,
        transaction_date: data.transaction_date,
        notes: data.notes,
      };
      if (!payload.reference) { toast('A unique reference is required', 'error'); return; }
      if (!payload.amount) { toast('Amount must be greater than zero', 'error'); return; }

      var q = isNew
        ? client().from('transactions').insert(payload)
        : client().from('transactions').update(payload).eq('id', t.id);

      q.then(function (res) {
        if (res.error) { toast(res.error.message, 'error'); return; }
        closeModal();
        toast(isNew ? 'Transaction added to the private ledger' : 'Transaction saved', 'ok');
        refresh();
      });
    });
  }

  /* ---------------- MUSIC ---------------- */
  VIEWS.music = {
    title: 'Music Management',
    sub: 'Playlists and tracks for the Coding Radio',
    render: function () {
      var pls = state.playlists.map(function (p) {
        var trks = state.tracks.filter(function (t) { return t.playlist_id === p.id; });
        return '<div class="admin-panel" style="margin-bottom:1rem">' +
          '<div class="admin-panel__head"><h3>' + esc(p.name) + ' <span class="admin-mono dim">(' + trks.length + ')</span></h3>' +
          '<div class="row gap-1">' +
            '<button class="btn btn--sm" data-add-track="' + esc(p.id) + '"><i data-lucide="plus"></i> Track</button>' +
            '<button class="btn btn--sm" data-rename-pl="' + esc(p.id) + '"><i data-lucide="pencil"></i> Rename</button>' +
            '<button class="btn btn--sm btn--danger" data-del-pl="' + esc(p.id) + '"><i data-lucide="trash-2"></i></button>' +
          '</div></div>' +
          (trks.length ? '<div class="admin-table-wrap"><table class="admin-table">' +
            '<thead><tr><th>#</th><th>Title</th><th>Artist</th><th>Audio</th><th></th></tr></thead><tbody>' +
            trks.map(function (t, i) {
              return '<tr><td class="admin-mono">' + (i + 1) + '</td><td>' + esc(t.title) + '</td>' +
                '<td>' + esc(t.artist || '—') + '</td>' +
                '<td class="admin-mono">' + esc(String(t.audio_url).split('/').pop()) + '</td>' +
                '<td class="admin-actions">' +
                  '<button class="admin-icon-btn" data-edit-track="' + esc(t.id) + '"><i data-lucide="pencil"></i></button>' +
                  '<button class="admin-icon-btn admin-icon-btn--danger" data-del-track="' + esc(t.id) + '"><i data-lucide="trash-2"></i></button>' +
                '</td></tr>';
            }).join('') + '</tbody></table></div>'
            : '<div class="admin-empty" style="padding:1.6rem">No tracks in this playlist yet.</div>') +
        '</div>';
      }).join('') || '<div class="admin-empty">No playlists yet.</div>';

      return '<div class="admin-panel__head" style="margin-bottom:1rem"><h3>Playlists</h3>' +
        '<button class="btn btn--solid btn--sm" id="addPlaylist"><i data-lucide="plus"></i> New Playlist</button></div>' + pls;
    },
    mount: function () {
      var add = $('addPlaylist');
      if (add) add.addEventListener('click', function () {
        openModal('New Playlist',
          '<form id="plForm" class="admin-form">' +
            fInput('name', 'Playlist name', '', true, 'Deep Work') +
            fInput('slug', 'Slug', '', true, 'deep-work') +
            '<button class="btn btn--solid btn--block" type="submit">Create Playlist</button>' +
          '</form>');
        $('plForm').addEventListener('submit', function (e) {
          e.preventDefault();
          var d = readForm($('plForm'));
          var slug = (d.slug || d.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          client().from('playlists').insert({ name: d.name, slug: slug, position: state.playlists.length })
            .then(function (res) {
              if (res.error) { toast(res.error.message, 'error'); return; }
              closeModal(); toast('Playlist created', 'ok'); refresh();
            });
        });
      });

      document.querySelectorAll('[data-add-track]').forEach(function (b) {
        b.addEventListener('click', function () { openTrack(null, b.getAttribute('data-add-track')); });
      });
      document.querySelectorAll('[data-edit-track]').forEach(function (b) {
        b.addEventListener('click', function () {
          var t = state.tracks.find(function (x) { return x.id === b.getAttribute('data-edit-track'); });
          openTrack(t);
        });
      });
      document.querySelectorAll('[data-del-track]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!confirm('Delete this track?')) return;
          client().from('tracks').delete().eq('id', b.getAttribute('data-del-track'))
            .then(function (res) {
              if (res.error) { toast(res.error.message, 'error'); return; }
              toast('Track deleted', 'ok'); refresh();
            });
        });
      });
      document.querySelectorAll('[data-rename-pl]').forEach(function (b) {
        b.addEventListener('click', function () {
          var p = state.playlists.find(function (x) { return x.id === b.getAttribute('data-rename-pl'); });
          openModal('Rename Playlist',
            '<form id="plForm2" class="admin-form">' +
              fInput('name', 'Playlist name', p ? p.name : '', true) +
              '<button class="btn btn--solid btn--block" type="submit">Save</button></form>');
          $('plForm2').addEventListener('submit', function (e) {
            e.preventDefault();
            var d = readForm($('plForm2'));
            client().from('playlists').update({ name: d.name }).eq('id', p.id)
              .then(function (res) {
                if (res.error) { toast(res.error.message, 'error'); return; }
                closeModal(); toast('Playlist renamed', 'ok'); refresh();
              });
          });
        });
      });
      document.querySelectorAll('[data-del-pl]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!confirm('Delete this playlist and all its tracks?')) return;
          client().from('playlists').delete().eq('id', b.getAttribute('data-del-pl'))
            .then(function (res) {
              if (res.error) { toast(res.error.message, 'error'); return; }
              toast('Playlist deleted', 'ok'); refresh();
            });
        });
      });
    },
  };

  function openTrack(t, playlistId) {
    var isNew = !t;
    var v = t || { title: '', artist: '', album: '', audio_url: '', artwork_url: '', playlist_id: playlistId };
    openModal(isNew ? 'New Track' : 'Edit Track',
      '<form id="trForm" class="admin-form">' +
        fSelect('playlist_id', 'Playlist', v.playlist_id, state.playlists.map(function (p) { return [p.id, p.name]; })) +
        fInput('title', 'Title', v.title, true) +
        fInput('artist', 'Artist', v.artist) +
        fInput('album', 'Album', v.album) +
        fUpload('audio_url', 'Audio file (mp3 / wav / ogg)', v.audio_url, 'music-files') +
        fUpload('artwork_url', 'Artwork (optional)', v.artwork_url, 'project-images') +
        '<button class="btn btn--solid btn--block" type="submit">' + (isNew ? 'Add Track' : 'Save Changes') + '</button>' +
      '</form>');
    $('trForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var d = readForm($('trForm'));
      if (!d.title || !d.audio_url) { toast('Title and audio file are required', 'error'); return; }
      var payload = {
        playlist_id: d.playlist_id, title: d.title, artist: d.artist,
        album: d.album, audio_url: d.audio_url, artwork_url: d.artwork_url,
        position: state.tracks.filter(function (t2) { return t2.playlist_id === d.playlist_id; }).length,
      };
      var q = isNew ? client().from('tracks').insert(payload) : client().from('tracks').update(payload).eq('id', t.id);
      q.then(function (res) {
        if (res.error) { toast(res.error.message, 'error'); return; }
        closeModal(); toast(isNew ? 'Track added' : 'Track saved', 'ok'); refresh();
      });
    });
  }

  /* ---------------- LOGS ---------------- */
  VIEWS.logs = {
    title: "Builder's Log",
    sub: 'Publish and manage journal entries',
    render: function () {
      var rows = state.logs.map(function (l) {
        return '<tr>' +
          '<td>' + esc(l.title) + '</td>' +
          '<td class="admin-mono">' + esc(l.category) + '</td>' +
          '<td><span class="admin-chip admin-chip--' + (l.published ? 'completed' : 'pending') + '">' + (l.published ? 'Published' : 'Draft') + '</span></td>' +
          '<td class="admin-mono">' + esc(String(l.created_at).slice(0, 10)) + '</td>' +
          '<td class="admin-actions">' +
            '<button class="admin-icon-btn" data-edit-log="' + esc(l.id) + '"><i data-lucide="pencil"></i></button>' +
            '<button class="admin-icon-btn admin-icon-btn--danger" data-del-log="' + esc(l.id) + '"><i data-lucide="trash-2"></i></button>' +
          '</td></tr>';
      }).join('') || '<tr><td colspan="5" class="admin-empty">No entries yet.</td></tr>';

      return '<div class="admin-panel__head" style="margin-bottom:1rem"><h3>Entries</h3>' +
        '<button class="btn btn--solid btn--sm" id="addLog"><i data-lucide="plus"></i> New Entry</button></div>' +
        '<div class="admin-panel"><div class="admin-table-wrap"><table class="admin-table">' +
        '<thead><tr><th>Title</th><th>Category</th><th>Status</th><th>Date</th><th></th></tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div></div>';
    },
    mount: function () {
      var add = $('addLog');
      if (add) add.addEventListener('click', function () { openLog(null); });
      document.querySelectorAll('[data-edit-log]').forEach(function (b) {
        b.addEventListener('click', function () {
          openLog(state.logs.find(function (x) { return x.id === b.getAttribute('data-edit-log'); }));
        });
      });
      document.querySelectorAll('[data-del-log]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (!confirm('Delete this entry?')) return;
          client().from('builder_logs').delete().eq('id', b.getAttribute('data-del-log'))
            .then(function (res) {
              if (res.error) { toast(res.error.message, 'error'); return; }
              toast('Entry deleted', 'ok'); refresh();
            });
        });
      });
    },
  };

  function openLog(l) {
    var isNew = !l;
    var v = l || { title: '', excerpt: '', content: '', category: 'Project', tags: [], image_url: '', published: true };
    openModal(isNew ? 'New Entry' : 'Edit Entry',
      '<form id="logForm" class="admin-form">' +
        fInput('title', 'Title', v.title, true) +
        fSelect('category', 'Category', v.category, [
          ['Project', 'Project'], ['Milestone', 'Milestone'], ['Learning', 'Learning'],
          ['Skill', 'Skill'], ['Achievement', 'Achievement'], ['Update', 'Update'],
        ]) +
        fTextarea('excerpt', 'Short description', v.excerpt) +
        fTextarea('content', 'Full content', v.content) +
        fInput('tags', 'Tags (comma separated)', (v.tags || []).join(', ')) +
        fUpload('image_url', 'Optional image', v.image_url, 'project-images') +
        fCheckbox('published', 'Published', v.published) +
        '<button class="btn btn--solid btn--block" type="submit">' + (isNew ? 'Create Entry' : 'Save Changes') + '</button>' +
      '</form>');
    $('logForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var d = readForm($('logForm'));
      var payload = {
        title: d.title, excerpt: d.excerpt, content: d.content, category: d.category,
        tags: splitList(d.tags), image_url: d.image_url, published: !!d.published,
      };
      if (!payload.title) { toast('Title is required', 'error'); return; }
      var q = isNew ? client().from('builder_logs').insert(payload) : client().from('builder_logs').update(payload).eq('id', l.id);
      q.then(function (res) {
        if (res.error) { toast(res.error.message, 'error'); return; }
        closeModal(); toast(isNew ? 'Entry created' : 'Entry saved', 'ok'); refresh();
      });
    });
  }

  /* ---------------- PROFILE ---------------- */
  VIEWS.profile = {
    title: 'Profile Management',
    sub: 'Public biography, status, skills, and timeline',
    render: function () {
      var p = state.profile || {};
      var skillRows = state.skills.map(function (s) {
        return '<tr><td class="admin-mono">' + esc(s.category) + '</td><td>' + esc(s.name) + '</td>' +
          '<td class="admin-actions">' +
            '<button class="admin-icon-btn admin-icon-btn--danger" data-del-skill="' + esc(s.id) + '"><i data-lucide="trash-2"></i></button>' +
          '</td></tr>';
      }).join('') || '<tr><td colspan="3" class="admin-empty">No skills yet.</td></tr>';

      var expRows = state.experience.map(function (e) {
        return '<tr><td>' + esc(e.role) + '</td><td>' + esc(e.organization || '—') + '</td>' +
          '<td class="admin-mono">' + esc(e.period || '—') + '</td>' +
          '<td class="admin-actions">' +
            '<button class="admin-icon-btn admin-icon-btn--danger" data-del-exp="' + esc(e.id) + '"><i data-lucide="trash-2"></i></button>' +
          '</td></tr>';
      }).join('') || '<tr><td colspan="4" class="admin-empty">No timeline entries yet.</td></tr>';

      return (
        '<div class="admin-panel">' +
          '<div class="admin-panel__head"><h3>Public Profile</h3></div>' +
          '<form id="profileForm" class="admin-form admin-form--grid">' +
            fInput('full_name', 'Full name', p.full_name || '') +
            fInput('role', 'Role', p.role || '') +
            fInput('headline', 'Headline', p.headline || '') +
            fInput('email', 'Email', p.email || '') +
            fInput('phone', 'Phone', p.phone || '') +
            fInput('location', 'Location', p.location || '') +
            fInput('github_url', 'GitHub URL', p.github_url || '') +
            fInput('linkedin_url', 'LinkedIn URL', p.linkedin_url || '') +
            fInput('instagram_url', 'Instagram URL', p.instagram_url || '') +
            fInput('youtube_url', 'YouTube URL', p.youtube_url || '') +
            fUpload('avatar_url', 'Profile image', p.avatar_url || '', 'profile-assets') +
            fTextarea('bio', 'Biography', p.bio || '') +
            '<button class="btn btn--solid" type="submit">Save Profile</button>' +
          '</form>' +
        '</div>' +

        '<div class="admin-cols" style="margin-top:1.2rem">' +
          '<div class="admin-panel">' +
            '<div class="admin-panel__head"><h3>Skills</h3>' +
            '<button class="btn btn--sm" id="addSkill"><i data-lucide="plus"></i> Add</button></div>' +
            '<div class="admin-table-wrap"><table class="admin-table">' +
            '<thead><tr><th>Category</th><th>Name</th><th></th></tr></thead><tbody>' + skillRows + '</tbody></table></div>' +
          '</div>' +
          '<div class="admin-panel">' +
            '<div class="admin-panel__head"><h3>Timeline</h3>' +
            '<button class="btn btn--sm" id="addExp"><i data-lucide="plus"></i> Add</button></div>' +
            '<div class="admin-table-wrap"><table class="admin-table">' +
            '<thead><tr><th>Role</th><th>Organisation</th><th>Period</th><th></th></tr></thead><tbody>' + expRows + '</tbody></table></div>' +
          '</div>' +
        '</div>'
      );
    },
    mount: function () {
      var pf = $('profileForm');
      if (pf) {
        pf.addEventListener('submit', function (e) {
          e.preventDefault();
          var d = readForm(pf);
          var payload = {
            full_name: d.full_name, role: d.role, headline: d.headline, bio: d.bio,
            email: d.email, phone: d.phone, location: d.location, avatar_url: d.avatar_url,
            github_url: d.github_url, linkedin_url: d.linkedin_url,
            instagram_url: d.instagram_url, youtube_url: d.youtube_url,
          };
          var q = state.profile
            ? client().from('profiles').update(payload).eq('id', session.user.id)
            : client().from('profiles').insert(Object.assign({ id: session.user.id }, payload));
          q.then(function (res) {
            if (res.error) { toast(res.error.message, 'error'); return; }
            toast('Profile saved', 'ok'); refresh();
          });
        });
      }

      var addSkill = $('addSkill');
      if (addSkill) {
        addSkill.addEventListener('click', function () {
          openModal('Add Skill',
            '<form id="skForm" class="admin-form">' +
              fInput('category', 'Category', 'Frontend Development', true) +
              fInput('name', 'Skill name', '', true) +
              '<button class="btn btn--solid btn--block" type="submit">Add Skill</button></form>');
          $('skForm').addEventListener('submit', function (e) {
            e.preventDefault();
            var d = readForm($('skForm'));
            client().from('skills').insert({ category: d.category, name: d.name, position: state.skills.length })
              .then(function (res) {
                if (res.error) { toast(res.error.message, 'error'); return; }
                closeModal(); toast('Skill added', 'ok'); refresh();
              });
          });
        });
      }

      var addExp = $('addExp');
      if (addExp) {
        addExp.addEventListener('click', function () {
          openModal('Add Timeline Entry',
            '<form id="exForm" class="admin-form">' +
              fInput('role', 'Role', '', true) +
              fInput('organization', 'Organisation', '') +
              fInput('location', 'Location', '') +
              fInput('period', 'Period (e.g. 2025)', '') +
              fInput('kind', 'Type (e.g. Current, Education)', 'Current') +
              fTextarea('highlights', 'Highlights (one per line)', '') +
              '<button class="btn btn--solid btn--block" type="submit">Add Entry</button></form>');
          $('exForm').addEventListener('submit', function (e) {
            e.preventDefault();
            var d = readForm($('exForm'));
            client().from('experience').insert({
              role: d.role, organization: d.organization, location: d.location,
              period: d.period, kind: d.kind,
              highlights: d.highlights.split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
              technologies: [], sort_order: state.experience.length,
            }).then(function (res) {
              if (res.error) { toast(res.error.message, 'error'); return; }
              closeModal(); toast('Timeline entry added', 'ok'); refresh();
            });
          });
        });
      }

      document.querySelectorAll('[data-del-skill]').forEach(function (b) {
        b.addEventListener('click', function () {
          client().from('skills').delete().eq('id', b.getAttribute('data-del-skill'))
            .then(function (res) { if (res.error) toast(res.error.message, 'error'); else refresh(); });
        });
      });
      document.querySelectorAll('[data-del-exp]').forEach(function (b) {
        b.addEventListener('click', function () {
          client().from('experience').delete().eq('id', b.getAttribute('data-del-exp'))
            .then(function (res) { if (res.error) toast(res.error.message, 'error'); else refresh(); });
        });
      });
    },
  };

  /* ---------------- SETTINGS ---------------- */
  VIEWS.settings = {
    title: 'Website Settings',
    sub: 'Public visibility, target, hero copy, and availability',
    render: function () {
      var s = state.settings || {};
      return '<div class="admin-panel">' +
        '<div class="admin-panel__head"><h3>Public Site Settings</h3></div>' +
        '<form id="settingsForm" class="admin-form admin-form--grid">' +
          fCheckbox('public_revenue', 'Show public revenue statistics on the site', s.public_revenue !== false) +
          fInput('financial_target', 'Financial target (Rupiah)', s.financial_target || CFG.financialTarget, false, '100000000', 'number') +
          fInput('availability', 'Availability badge', s.availability || 'Open to Internship & Opportunities') +
          fInput('hero_title', 'Hero headline', s.hero_title || 'BUILDING BEYOND THE EXPECTED.') +
          fInput('hero_subtitle', 'Hero subtitle', s.hero_subtitle || 'Full-Stack Developer / Digital Builder / Entrepreneur') +
          fCheckbox('music_enabled', 'Enable the Coding Radio', s.music_enabled !== false) +
          '<button class="btn btn--solid" type="submit">Save Settings</button>' +
        '</form>' +
        '<div class="state-note"><i data-lucide="shield"></i> Turning off public revenue hides the Money Archive metrics from visitors. ' +
        'The underlying transactions are never publicly readable either way.</div>' +
      '</div>';
    },
    mount: function () {
      var sf = $('settingsForm');
      if (sf) {
        sf.addEventListener('submit', function (e) {
          e.preventDefault();
          var d = readForm(sf);
          var payload = {
            public_revenue: !!d.public_revenue,
            financial_target: Math.max(0, Math.round(Number(d.financial_target) || 0)),
            availability: d.availability,
            hero_title: d.hero_title,
            hero_subtitle: d.hero_subtitle,
            music_enabled: !!d.music_enabled,
          };
          var q = state.settings
            ? client().from('site_settings').update(payload).eq('id', true)
            : client().from('site_settings').insert(payload);
          q.then(function (res) {
            if (res.error) { toast(res.error.message, 'error'); return; }
            toast('Settings saved', 'ok'); refresh();
          });
        });
      }
    },
  };

  /* ==========================================================
     FORM HELPERS
     ========================================================== */
  function fInput(name, label, value, required, placeholder, type) {
    return '<div><label class="field-label" for="f_' + name + '">' + esc(label) + '</label>' +
      '<input class="field" id="f_' + name + '" name="' + name + '" type="' + (type || 'text') + '" ' +
      'value="' + esc(value == null ? '' : value) + '"' +
      (required ? ' required' : '') +
      (placeholder ? ' placeholder="' + esc(placeholder) + '"' : '') + '></div>';
  }
  function fTextarea(name, label, value) {
    return '<div><label class="field-label" for="f_' + name + '">' + esc(label) + '</label>' +
      '<textarea class="field" id="f_' + name + '" name="' + name + '" rows="4">' + esc(value == null ? '' : value) + '</textarea></div>';
  }
  function fSelect(name, label, value, opts) {
    return '<div><label class="field-label" for="f_' + name + '">' + esc(label) + '</label>' +
      '<select class="field select" id="f_' + name + '" name="' + name + '">' +
      opts.map(function (o) {
        return '<option value="' + esc(o[0]) + '"' + (String(value) === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
      }).join('') + '</select></div>';
  }
  function fCheckbox(name, label, checked) {
    return '<div class="admin-check"><label><input type="checkbox" name="' + name + '"' + (checked ? ' checked' : '') + '> ' + esc(label) + '</label></div>';
  }
  function fUpload(name, label, value, bucket) {
    return '<div><label class="field-label" for="f_' + name + '">' + esc(label) + '</label>' +
      '<div class="admin-upload">' +
        '<input type="file" id="file_' + name + '" accept="image/*,audio/*" data-bucket="' + esc(bucket) + '">' +
        '<input class="field" id="f_' + name + '" name="' + name + '" value="' + esc(value || '') + '" placeholder="URL or upload a file">' +
      '</div>' +
      '<div class="admin-upload-status" id="up_' + name + '"></div></div>';
  }

  function readForm(form) {
    var out = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') out[el.name] = el.checked;
      else if (el.type === 'file') return;
      else out[el.name] = el.value;
    });
    return out;
  }
  function splitList(s) {
    return String(s || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean);
  }

  /* ==========================================================
     MODAL
     ========================================================== */
  function openModal(title, html) {
    $('adminModalTitle').textContent = title;
    $('adminModalBody').innerHTML = html;
    $('adminModal').classList.add('is-open');
    document.body.style.overflow = 'hidden';
    if (window.lucide) window.lucide.createIcons();
    bindUploads();
  }
  function closeModal() {
    $('adminModal').classList.remove('is-open');
    document.body.style.overflow = '';
  }

  /* ==========================================================
     STORAGE UPLOAD
     ========================================================== */
  function bindUploads() {
    document.querySelectorAll('.admin-upload input[type="file"]').forEach(function (input) {
      input.addEventListener('change', function () {
        var file = input.files && input.files[0];
        if (!file) return;
        var bucket = input.getAttribute('data-bucket');
        var name = input.id.replace('file_', '');
        var status = $('up_' + name);
        var field = $('f_' + name);
        if (status) status.textContent = 'Uploading…';

        var path = bucket + '/' + Date.now() + '-' + file.name.replace(/[^\w.\-]+/g, '_');
        client().storage.from(bucket).upload(path, file, { upsert: true })
          .then(function (res) {
            if (res.error) throw res.error;
            var url = client().storage.from(bucket).getPublicUrl(path).data.publicUrl;
            if (field) field.value = url;
            if (status) status.textContent = 'Uploaded → ' + url.split('/').pop();
          })
          .catch(function (e) {
            if (status) status.textContent = 'Upload failed: ' + e.message;
          });
      });
    });
  }

  /* ==========================================================
     NAV / RENDER
     ========================================================== */
  function renderView() {
    var v = VIEWS[state.view];
    if (!v) return;
    $('viewTitle').textContent = v.title;
    $('viewSub').textContent = v.sub;
    var root = $('viewRoot');
    root.innerHTML = v.render();
    if (window.lucide) window.lucide.createIcons();
    if (v.mount) v.mount();

    document.querySelectorAll('[data-goto]').forEach(function (b) {
      b.addEventListener('click', function () { switchView(b.getAttribute('data-goto')); });
    });
  }

  function switchView(name) {
    if (!VIEWS[name]) return;
    state.view = name;
    document.querySelectorAll('.admin-nav__item').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-view') === name);
    });
    renderView();
    window.scrollTo({ top: 0 });
  }

  function refresh() {
    return loadAll().then(function () { renderView(); });
  }

  /* ==========================================================
     BOOT
     ========================================================== */
  function boot() {
    var pill = $('connPill');
    if (pill) pill.innerHTML = '<i data-lucide="wifi"></i> Connected';

    document.querySelectorAll('.admin-nav__item').forEach(function (b) {
      b.addEventListener('click', function () { switchView(b.getAttribute('data-view')); });
    });

    var burger = $('adminBurger');
    var side = $('adminSide');
    if (burger && side) {
      burger.addEventListener('click', function () { side.classList.toggle('is-open'); });
    }

    $('logoutBtn').addEventListener('click', function () {
      client().auth.signOut().then(function () { window.location.replace('login.html'); });
    });

    $('adminModalClose').addEventListener('click', closeModal);
    document.querySelector('.admin-modal__backdrop').addEventListener('click', closeModal);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && $('adminModal').classList.contains('is-open')) closeModal();
    });

    refresh();

    // Live refresh of the metrics panel
    var channel = client().channel('admin-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'transactions' }, function () { refresh(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'revenue_periods' }, function () { refresh(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, function () { refresh(); })
      .subscribe();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', guard);
  else guard();
})();
