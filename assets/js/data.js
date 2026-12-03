/* ============================================================
   THE BLACK ARCHIVE — data.js
   Single data access layer.
   - Reads from Supabase when configured.
   - Falls back to local seed data (your REAL content) when not.
   - Never fabricates revenue: finance falls back to an explicit
     "not connected" state.
   ============================================================ */

(function () {
  'use strict';

  var CFG = window.ARCHIVE_CONFIG;

  /* ==========================================================
     1. SUPABASE CLIENT
     ========================================================== */
  var sb = null;
  var sbReady = false;
  var schemaCheck = null;

  function initSupabase() {
    if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) return false;
    if (!window.supabase || !window.supabase.createClient) return false;
    try {
      sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true },
        realtime: { params: { eventsPerSecond: 5 } },
      });
    } catch (e) {
      console.warn('[archive] Supabase init failed:', e.message);
      sb = null;
      return false;
    }

    // The project can be reachable while the schema is still missing (the
    // SQL migrations have not been run yet). Probe once so every fetch falls
    // back to the local seed instead of querying a table that does not exist.
    schemaCheck = sb
      .from('public_metrics')
      .select('id')
      .limit(1)
      .then(function (r) {
        if (r.error) throw r.error;
        sbReady = true;
        emit('ready', null);
        return true;
      })
      .catch(function (e) {
        console.warn('[archive] Supabase is reachable but the schema is missing (' + e.message + '). Run the files in supabase/migrations — running on the local seed.');
        return false;
      });
    return true;
  }

  // Resolves to true once the schema is confirmed, false otherwise.
  function ready() {
    if (!sb) return Promise.resolve(false);
    if (!schemaCheck) return Promise.resolve(sbReady);
    return schemaCheck;
  }

  /* ==========================================================
     2. LOCAL SEED DATA — real content extracted from the
        existing portfolio. Nothing here is invented.
     ========================================================== */

  /* Politeknik IDN Bogor runs the odd semester from September and the even one
     from March, and semester 1 started in September 2024 — so the number moves
     on its own on 1 March and 1 September each year. */
  var SEMESTER_START = { year: 2024, month: 8 }; // month is 0-indexed: 8 = September

  function currentSemester(now) {
    now = now || new Date();
    var months = (now.getFullYear() - SEMESTER_START.year) * 12 + (now.getMonth() - SEMESTER_START.month);
    if (months < 0) months = 0;
    return 1 + Math.floor(months / 6);
  }

  var SEED = {
    profile: {
      name: 'Naura Khairun Nisa',
      role: 'Full-Stack Developer',
      headline: 'Building Beyond The Expected.',
      description:
        'A developer who turns ideas into functional digital products, builds businesses through code, and documents every step of the journey.',
      email: 'naurak688@gmail.com',
      academicEmail: 'naurak688@idn.ac.id',
      phone: '+62 8967 0049 329',
      location: 'Cikarang, West Java',
      github: 'https://github.com/k4yyy7',
      linkedin: 'https://www.linkedin.com/in/naura-khairunnisa-610b77315',
      instagram: 'https://www.instagram.com/naura.khrr',
      youtube: 'https://youtube.com/@nhaur6641',
      portrait: 'me.jpeg',
      gpa: '3.85',
      cohort: '2025',
      school: 'Politeknik IDN Bogor',
      major: 'Software Engineering Technology',
      semester: 'Semester ' + currentSemester(),
      current: [
        'Building digital products.',
        'Managing freelance projects.',
        'Developing technical skills.',
        'Working toward financial independence.',
      ],
      philosophy:
        'I am not simply collecting projects. I am building skills, creating digital products, serving clients, growing a business, and documenting my journey.',
    },

    /* Every project below comes from the existing index.html /
       projects.html — real names, real links, real descriptions. */
    projects: [
      {
        slug: 'daily-safety-report-system',
        title: 'Daily Safety Report System',
        category: 'client',
        year: '2025',
        description:
          'Fleet safety reporting web app — Admin CRUD, daily and monthly charts, and Excel export for PT Sakura Java Indonesia.',
        problem:
          'Safety reporting was still manual, so the safety department had no fast way to consolidate daily fleet activity into a report.',
        solution:
          'A reporting web app with an admin CRUD layer, daily and monthly data visualisation, and one-click Excel export that replaced the manual paperwork flow.',
        contribution:
          'Built the admin CRUD system, the Chart.js daily and monthly visualisations, the Excel export workflow, and the delivery-note (Surtat Jalan) module.',
        technologies: ['Laravel', 'MySQL', 'Chart.js', 'PHPExcel', 'Tailwind'],
        thumbnail: 'sakuraproject.png',
        gallery: [],
        github: 'https://github.com/k4yyy7/PPIC_DELIVERY.git',
        demo: '',
        status: 'Live',
        featured: true,
        visibility: 'public',
      },
      {
        slug: 'drive-your-dream',
        title: 'Drive Your Dream',
        category: 'academic',
        year: '2024',
        description:
          'Car rental platform with 10+ enhanced CRUD features — booking system, user management, and refined UX.',
        problem:
          'A campus project needed a car rental flow that went beyond a plain CRUD table and felt usable for real renters.',
        solution:
          'A full booking platform with vehicle availability, booking lifecycle, and user management, extended with 10 additional features over the base CRUD.',
        contribution:
          'Implemented the booking flow, the user management module, and the additional feature set that extended the standard CRUD scope.',
        technologies: ['PHP', 'Laravel', 'MySQL', 'Bootstrap'],
        thumbnail: 'driveyourdream.png',
        gallery: [],
        github: 'https://github.com/k4yyy7/web-DYD.git',
        demo: 'https://youtu.be/fuDL4ZOcFzQ',
        status: 'Academic',
        featured: true,
        visibility: 'public',
      },
      {
        slug: 'complaint-system',
        title: 'Complaint System',
        category: 'academic',
        year: '2025',
        description:
          'Public complaint platform — users submit issues, admins provide structured feedback and response tracking.',
        problem:
          'Public complaints arrived without structure and there was no way to track whether an admin had responded.',
        solution:
          'A complaint intake site where the public submits an issue and admins reply with structured feedback, keeping response status visible end to end.',
        contribution:
          'Built the complaint submission flow, the admin response and feedback panel, and the response-tracking status logic.',
        technologies: ['PHP', 'Laravel', 'MySQL'],
        thumbnail: 'pengaduanweb.png',
        gallery: [],
        github: 'https://github.com/k4yyy7/web-complaint',
        demo: '',
        status: 'Academic',
        featured: false,
        visibility: 'public',
      },
      {
        slug: 'karate-dojo-promotional-site',
        title: 'Karate Dojo Promotional Site',
        category: 'client',
        year: '2025',
        description:
          'Promotional website with member profiles, training schedules, photo galleries, and online registration.',
        problem:
          'A dojo needed a public presence that could promote classes and let new members register online.',
        solution:
          'A promotional site with member profiles, a training schedule, photo galleries, and an online member registration flow.',
        contribution:
          'Delivered the full front end, the schedule and gallery sections, and the online registration form handling.',
        technologies: ['HTML/CSS', 'JavaScript', 'PHP'],
        thumbnail: 'dojo.png',
        gallery: [],
        github: 'https://github.com/k4yyy7/dojo-gracik.git',
        demo: '',
        status: 'Client',
        featured: false,
        visibility: 'public',
      },
      {
        slug: 'ticketing-app',
        title: 'Ticketing App',
        category: 'academic',
        year: '2025',
        description:
          'Online ticket booking for events and transportation — built natively with Flutter and Dart.',
        problem:
          'Event and transport tickets were being sold by hand, with no shared availability view.',
        solution:
          'A native mobile app where tickets for events and transportation can be browsed and booked on device.',
        contribution:
          'Built the Flutter/Dart application, including the ticket browsing and booking screens.',
        technologies: ['Flutter', 'Dart', 'Firebase'],
        thumbnail: 'tiketing.png',
        gallery: [],
        github: '',
        demo: 'https://youtu.be/K7aTKvTpXiE',
        status: 'Mobile',
        featured: false,
        visibility: 'public',
      },
      {
        slug: 'birthday-costume-website',
        title: 'Birthday Costume Website',
        category: 'personal',
        year: '2025',
        description:
          'Catalog and booking site — gallery, online booking form, and customer testimonials.',
        problem:
          'A costume rental business had no way to show its catalogue or accept bookings online.',
        solution:
          'A catalogue site with a browsable gallery, an online booking form, and a testimonials section.',
        contribution:
          'Built the catalogue and gallery, the online booking form, and the testimonial display.',
        technologies: ['HTML/CSS', 'JavaScript', 'PHP'],
        thumbnail: 'birthdayy.png',
        gallery: [],
        github: 'https://github.com/k4yyy7/webjira.git',
        demo: '',
        status: 'Personal',
        featured: false,
        visibility: 'public',
      },
      {
        slug: 'website-tailwind',
        title: 'Website Tailwind',
        category: 'academic',
        year: '2024',
        description: 'Responsive and minimal landing page built with Tailwind CSS.',
        problem: 'A landing page exercise focused on utility-first responsive layout.',
        solution: 'A clean, minimal, fully responsive landing page built with Tailwind utility classes.',
        contribution: 'Designed and implemented the responsive landing page layout.',
        technologies: ['Tailwind CSS', 'HTML/CSS'],
        thumbnail: 'portweb_tailwind.jpg',
        gallery: [],
        github: 'https://github.com/k4yyy7/portweb_tailwind.git',
        demo: '',
        status: 'Academic',
        featured: false,
        visibility: 'public',
      },
      {
        slug: 'food-store',
        title: 'Food Store',
        category: 'academic',
        year: '2025',
        description: 'Food ordering app with simple UI and fast search feature.',
        problem: 'A menu needed a fast way to find an item and place an order.',
        solution: 'A food ordering interface with a simple UI and a fast search across the menu.',
        contribution: 'Implemented the ordering interface and the search feature.',
        technologies: ['HTML/CSS', 'JavaScript', 'PHP'],
        thumbnail: 'food_store.png',
        gallery: [],
        github: '',
        demo: 'https://youtu.be/1lMKLd8uuho',
        status: 'Academic',
        featured: false,
        visibility: 'public',
      },
      {
        slug: 'laravel-cashier',
        title: 'Laravel Cashier',
        category: 'academic',
        year: '2025',
        description: 'Simple Laravel-based POS app with product and transaction management.',
        problem: 'A point-of-sale workflow needed product and transaction handling in one place.',
        solution: 'A Laravel POS application covering product management and transaction recording.',
        contribution: 'Built the product management and transaction modules on Laravel.',
        technologies: ['Laravel', 'MySQL', 'PHP'],
        thumbnail: 'kasir_laravel.png',
        gallery: [],
        github: '',
        demo: 'https://youtu.be/rzTZHgPnSvU',
        status: 'Academic',
        featured: false,
        visibility: 'public',
      },
      {
        slug: 'bank-sha',
        title: 'Bank Sha',
        category: 'academic',
        year: '2025',
        description: 'Digital banking app with transfer, balance check, and transaction history features.',
        problem: 'A banking flow exercise requiring transfers, balances, and a history view.',
        solution: 'A digital banking app supporting transfers, balance checks, and transaction history.',
        contribution: 'Implemented the transfer flow, balance lookup, and transaction history.',
        technologies: ['HTML/CSS', 'JavaScript', 'PHP', 'MySQL'],
        thumbnail: 'bank.png',
        gallery: [],
        github: '',
        demo: 'https://youtu.be/cKIrFStQUqo',
        status: 'Academic',
        featured: false,
        visibility: 'public',
      },
      {
        slug: 'medhub-app',
        title: 'MedHub App',
        category: 'academic',
        year: '2025',
        description:
          'MedHub is a mobile app built with Dart and Flutter, enabling users to book doctor appointments easily across various specialties.',
        problem: 'Booking a doctor appointment meant calling around with no way to compare specialties.',
        solution: 'A mobile app that lists doctors by specialty and lets a patient book an appointment directly.',
        contribution: 'Built the Flutter/Dart mobile application and the appointment booking flow.',
        technologies: ['Flutter', 'Dart', 'Firebase'],
        thumbnail: 'medhub_app.png',
        gallery: [],
        github: 'https://github.com/k4yyy7/website-Medhub.git',
        demo: '',
        status: 'Mobile',
        featured: false,
        visibility: 'public',
      },
      {
        slug: 'doctor-app',
        title: 'Doctor App',
        category: 'academic',
        year: '2025',
        description: 'Doctor App simplifies online doctor consultations and appointments.',
        problem: 'Consultations required scheduling and information that patients usually got offline.',
        solution: 'An app that moves doctor consultation and appointment scheduling online.',
        contribution: 'Implemented the consultation and appointment scheduling screens.',
        technologies: ['Flutter', 'Dart', 'Firebase'],
        thumbnail: 'doctor.png',
        gallery: [],
        github: '',
        demo: 'https://youtu.be/cHzEQgSzgbM',
        status: 'Mobile',
        featured: false,
        visibility: 'public',
      },
    ],

    experience: [
      {
        role: 'PPIC Delivery & Web Developer Intern',
        org: 'PT Sakura Java Indonesia',
        location: 'Cikarang, West Java',
        year: '2025',
        kind: 'Current',
        points: [
          'Developing Safety Item Reporting Website to digitalize manual reporting processes',
          'Built Admin CRUD system with daily & monthly data visualization using Chart.js',
          'Implemented Export to Excel feature for safety department reporting workflows',
          'Managing delivery notes (Surat Jalan) and assisting logistics operations',
        ],
        technologies: ['Laravel', 'MySQL', 'Chart.js', 'PHPExcel', 'Tailwind'],
      },
      {
        role: 'Software Engineering Speaker',
        org: 'IDN Teaching · Hidayatunnajah School',
        location: 'Bekasi',
        year: '2025',
        kind: 'Speaking',
        points: [
          'Presented on Software Engineering career paths and tech industry landscape',
          'Introduced foundational skills & technical requirements for IT careers to students',
          'Inspired students toward digital and programming skills development',
        ],
        technologies: ['Public Speaking', 'Mentoring', 'Education'],
      },
      {
        role: 'Software Engineering Student',
        org: 'Politeknik IDN Bogor',
        location: 'Bogor',
        year: '2024',
        kind: 'Education',
        points: [
          'Specializing in web and mobile development — Laravel, Flutter, modern frameworks',
          'Maintaining GPA of 3.85 across all semesters',
          'Building 6+ projects spanning web apps, mobile apps, and client websites',
        ],
        technologies: ['Laravel', 'Flutter', 'JavaScript', 'MySQL', 'Git'],
      },
      {
        role: 'Security Division Member',
        org: 'Pondok Hamalatul Qur\'an',
        location: 'Karawang',
        year: '2020',
        kind: 'Organization',
        points: [
          'Managed event security and discipline for school activities',
          'Developed leadership and organizational skills in high-pressure environments',
          'Coordinated team logistics and scheduling for events',
        ],
        technologies: ['Leadership', 'Teamwork', 'Organization'],
      },
    ],

    skills: [
      {
        group: 'Frontend Development',
        icon: 'layout',
        items: ['HTML5', 'CSS3', 'JavaScript', 'Tailwind CSS', 'Bootstrap'],
      },
      {
        group: 'Backend Development',
        icon: 'server',
        items: ['PHP', 'Laravel', 'Python', 'REST APIs'],
      },
      {
        group: 'Database',
        icon: 'database',
        items: ['MySQL', 'Supabase', 'PostgreSQL', 'Firebase'],
      },
      {
        group: 'Mobile Development',
        icon: 'smartphone',
        items: ['Flutter', 'Dart'],
      },
      {
        group: 'Tools & Workflow',
        icon: 'wrench',
        items: ['Git', 'GitHub', 'VS Code', 'Figma', 'Postman', 'npm'],
      },
    ],

    hobbies: [
      { name: 'Music Discovery', desc: 'Always exploring new genres — K-Pop, Indie, Lo-fi, Synthwave', icon: 'music' },
      { name: 'Gaming', desc: 'RPG worlds, puzzle challenges, and indie gems', icon: 'gamepad-2' },
      { name: 'Coding & Building', desc: 'Building side projects, experimenting with new tech', icon: 'code-2' },
      { name: 'Exploring New Things', desc: 'Diving into AI tools, new frameworks, and creative workflows', icon: 'compass' },
      { name: 'Reading', desc: 'Sci-fi novels, philosophy, and tech articles', icon: 'book-open' },
      { name: 'Photography', desc: 'Capturing street moments and nature scenes', icon: 'camera' },
    ],

    /* The AI tools I actually work with. These are assistants I drive —
       no autonomous agents, no partnerships, just the tools in my corner. */
    aiSquad: [
      {
        name: 'Claude',
        role: 'Code Architect',
        icon: 'brain',
        desc: 'Long-context reading of my own codebases, architecture trade-offs, and the hard bugs that take hours to trace.',
        detail: 'Used for design reviews, refactoring plans, and explaining code I did not write yesterday.',
      },
      {
        name: 'ChatGPT',
        role: 'Creative Strategist',
        icon: 'sparkles',
        desc: 'Naming, product copy, and turning a rough idea into something a client can picture.',
        detail: 'Used for positioning, copy drafts, and the boring 80% of writing that still has to ship.',
      },
      {
        name: 'BlackBox AI',
        role: 'Coding Assistant',
        icon: 'square-terminal',
        desc: 'Fast inline completions and small snippets while I am in the middle of writing a file.',
        detail: 'Used for boilerplate, small utilities, and quick syntax questions.',
      },
      {
        name: 'Antigravity',
        role: 'Development Workspace',
        icon: 'rocket',
        desc: 'An agent-style workspace where a task can run while I keep the overall direction.',
        detail: 'Used for bounded, well-specified chores — never for the final call.',
      },
    ],

    /* Playlists seed from the two real MP3 files in the repo.
       'src' is a repo-relative path — the audio resolves from
       the site root, so it keeps working after deployment. */
    playlists: [
      {
        name: 'Coding Focus',
        slug: 'coding-focus',
        tracks: [
          {
            title: 'Moth to a Flame',
            artist: 'The Weeknd',
            album: 'After Hours',
            src: 'theweeknd.mp3',
            duration: null,
          },
          {
            title: 'Moth to a Flame (alt file)',
            artist: 'The Weeknd',
            album: 'After Hours',
            src: 'moth-to-a-flame.mp3',
            duration: null,
          },
        ],
      },
      { name: 'Deep Work', slug: 'deep-work', tracks: [] },
      { name: 'Late Night Coding', slug: 'late-night-coding', tracks: [] },
      { name: 'Ambient Productivity', slug: 'ambient-productivity', tracks: [] },
      { name: 'Motivation Mode', slug: 'motivation-mode', tracks: [] },
    ],

    /* Builder's Log seed — written from the real project history. */
    logs: [
      {
        title: 'Daily Safety Report System goes live',
        date: '2025',
        category: 'Milestone',
        excerpt:
          'The safety reporting web app I built during my internship at PT Sakura Java Indonesia moved into production use.',
        content:
          'Replaced the manual daily reporting process with a web app: admin CRUD, daily and monthly Chart.js visualisations, and Excel export for the safety department.',
        tags: ['Laravel', 'MySQL', 'Internship'],
        image: 'sakuraproject.png',
        published: true,
      },
      {
        title: 'Moved from PHP coursework to Laravel',
        date: '2025',
        category: 'Learning',
        excerpt:
          'Spent a semester moving from plain PHP pages to Laravel, which changed how I structure every project.',
        content:
          'Learning MVC properly, then applying it to real client work: the safety reporting system and the complaint platform both use it.',
        tags: ['PHP', 'Laravel'],
        image: '',
        published: true,
      },
      {
        title: 'Built MedHub — booking doctors across specialties',
        date: '2025',
        category: 'Project',
        excerpt:
          'A Flutter and Dart mobile app that lets patients browse doctors by specialty and book an appointment.',
        content:
          'The idea was simple: no more calling around. Pick a specialty, pick a doctor, book a slot.',
        tags: ['Flutter', 'Dart', 'Firebase'],
        image: 'medhub_app.png',
        published: true,
      },
    ],

    /* No revenue figures are seeded. The financial dashboard starts
       at Rp0 until real transactions are entered in the admin. */
    finance: {
      connected: false,
      totalRevenue: 0,
      monthlyRevenue: 0,
      totalOrders: 0,
      avgOrderValue: 0,
      monthly: [],
      milestones: [],
    },
  };

  /* ==========================================================
     3. PUBLIC API
     ========================================================== */
  var listeners = { projects: [], finance: [], logs: [], settings: [], ready: [], music: [] };

  function emit(evt, payload) {
    (listeners[evt] || []).forEach(function (fn) {
      try { fn(payload); } catch (e) { console.error(e); }
    });
  }

  function isConnected() { return sbReady; }

  function mapProject(row) {
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      category: row.category,
      year: row.year || (row.created_at ? String(new Date(row.created_at).getFullYear()) : ''),
      description: row.description || '',
      problem: row.problem || '',
      solution: row.solution || '',
      contribution: row.contribution || '',
      technologies: row.technologies || [],
      thumbnail: row.thumbnail_url || '',
      gallery: row.gallery || [],
      github: row.github_url || '',
      demo: row.demo_url || '',
      status: row.status || '',
      featured: !!row.featured,
      visibility: row.visibility || 'public',
    };
  }

  function mapLog(row) {
    return {
      id: row.id,
      title: row.title,
      date: row.date || (row.created_at || ''),
      category: row.category || 'Update',
      excerpt: row.excerpt || '',
      content: row.content || '',
      tags: row.tags || [],
      image: row.image_url || '',
      published: row.published !== false,
    };
  }

  function mapMetric(row) {
    return {
      totalRevenue: Number(row.total_revenue || 0),
      monthlyRevenue: Number(row.monthly_revenue || 0),
      totalOrders: Number(row.total_orders || 0),
      avgOrderValue: Number(row.avg_order_value || 0),
      target: Number(row.target || CFG.financialTarget),
      updatedAt: row.updated_at,
    };
  }

  /* ---------------- PROJECTS ---------------- */
  function getProjects() {
    return ready().then(function (ok) {
      if (!ok) return SEED.projects.slice();
      return sb
        .from('projects')
        .select('*')
        .eq('visibility', 'public')
        .order('created_at', { ascending: false })
        .then(function (res) {
          if (res.error) throw res.error;
          return res.data.map(mapProject);
        })
        .catch(function (e) {
          console.warn('[archive] projects fetch failed, using local seed:', e.message);
          return SEED.projects.slice();
        });
    });
  }

  /* ---------------- BUILDER'S LOG ---------------- */
  function getLogs() {
    return ready().then(function (ok) {
      if (!ok) return SEED.logs.slice();
      return sb
        .from('builder_logs')
        .select('*')
        .eq('published', true)
        .order('created_at', { ascending: false })
        .then(function (res) {
          if (res.error) throw res.error;
          return res.data.map(mapLog);
        })
        .catch(function (e) {
          console.warn('[archive] logs fetch failed, using local seed:', e.message);
          return SEED.logs.slice();
        });
    });
  }

  /* ---------------- PUBLIC METRICS (aggregate only) ---------------- */
  function getPublicMetrics() {
    return ready().then(function (ok) {
      if (!ok) return Object.assign({}, SEED.finance, { connected: false });
      return Promise.all([
        sb.from('public_metrics').select('*').limit(1),
        sb.from('public_revenue_monthly').select('*').order('month', { ascending: true }),
        sb.from('public_milestones').select('*').order('achieved_at', { ascending: true }),
      ])
        .then(function (r) {
          var m = r[0], mo = r[1], mi = r[2];
          if (m.error) throw m.error;
          var row = m.data && m.data[0];
          var metric = row
            ? mapMetric(row)
            : {
                totalRevenue: 0,
                monthlyRevenue: 0,
                totalOrders: 0,
                avgOrderValue: 0,
                target: CFG.financialTarget,
              };
          metric.connected = true;
          metric.monthly = (mo.data || []).map(function (x) {
            return { month: x.month, revenue: Number(x.revenue || 0), orders: Number(x.orders || 0) };
          });
          metric.milestones = (mi.data || []).map(function (x) {
            return {
              id: x.id,
              title: x.title,
              description: x.description || '',
              achievedAt: x.achieved_at,
              amount: x.amount != null ? Number(x.amount) : null,
            };
          });
          return metric;
        })
        .catch(function (e) {
          console.warn('[archive] metrics fetch failed:', e.message);
          return Object.assign({}, SEED.finance, { connected: false });
        });
    });
  }

  /* ---------------- SITE SETTINGS ---------------- */
  function getSettings() {
    var def = {
      public_revenue: CFG.financePublic,
      financial_target: CFG.financialTarget,
      availability: 'Open to Internship & Opportunities',
      hero_title: 'BUILDING BEYOND THE EXPECTED.',
      hero_subtitle: 'Full-Stack Developer / Digital Builder / Entrepreneur',
      music_enabled: true,
    };
    return ready().then(function (ok) {
      if (!ok) return def;
      return sb
        .from('site_settings')
        .select('*')
        .limit(1)
        .then(function (res) {
          if (res.error) throw res.error;
          var row = res.data && res.data[0];
          if (!row) return def;
          return Object.assign(def, {
            public_revenue: row.public_revenue !== false,
            financial_target: Number(row.financial_target || def.financial_target),
            availability: row.availability || def.availability,
            hero_title: row.hero_title || def.hero_title,
            hero_subtitle: row.hero_subtitle || def.hero_subtitle,
            music_enabled: row.music_enabled !== false,
          });
        })
        .catch(function () { return def; });
    });
  }

  /* ---------------- MUSIC ---------------- */
  function getPlaylists() {
    return ready().then(function (ok) {
      if (!ok) return SEED.playlists.map(function (p) { return Object.assign({}, p); });
      return Promise.all([
        sb.from('playlists').select('*').order('position', { ascending: true }),
        sb.from('tracks').select('*').order('position', { ascending: true }),
      ])
        .then(function (r) {
          if (r[0].error) throw r[0].error;
          var pls = r[0].data || [];
          var tracks = r[1].data || [];
          return pls.map(function (p) {
            return {
              id: p.id,
              name: p.name,
              slug: p.slug,
              tracks: tracks
                .filter(function (t) { return t.playlist_id === p.id; })
                .map(function (t) {
                  return {
                    id: t.id,
                    title: t.title,
                    artist: t.artist,
                    album: t.album || '',
                    src: t.audio_url,
                    duration: t.duration,
                  };
                }),
            };
          });
        })
        .catch(function (e) {
          console.warn('[archive] playlists fetch failed, using local seed:', e.message);
          return SEED.playlists.map(function (p) { return Object.assign({}, p); });
        });
    });
  }

  /* ---------------- PROFILE / SKILLS / EXPERIENCE ---------------- */
  function getProfile() {
    return ready().then(function (ok) {
      if (!ok) return SEED.profile;
      return sb
        .from('public_profile')
        .select('*')
        .limit(1)
        .then(function (res) {
          if (res.error) throw res.error;
          var row = res.data && res.data[0];
          if (!row) return SEED.profile;
          return Object.assign({}, SEED.profile, {
            name: row.full_name || SEED.profile.name,
            role: row.role || SEED.profile.role,
            headline: row.headline || SEED.profile.headline,
            description: row.bio || SEED.profile.description,
            email: row.email || SEED.profile.email,
            github: row.github_url || SEED.profile.github,
            linkedin: row.linkedin_url || SEED.profile.linkedin,
            portrait: row.avatar_url || SEED.profile.portrait,
          });
        })
        .catch(function () { return SEED.profile; });
    });
  }

  function getSkills() {
    return ready().then(function (ok) {
      if (!ok) return SEED.skills;
      return sb
        .from('skills')
        .select('*')
        .order('position', { ascending: true })
        .then(function (res) {
          if (res.error) throw res.error;
          var rows = res.data || [];
          if (!rows.length) return SEED.skills;
          var groups = {};
          rows.forEach(function (r) {
            if (!groups[r.category]) groups[r.category] = [];
            groups[r.category].push(r.name);
          });
          return Object.keys(groups).map(function (g) {
            return { group: g, icon: 'code-2', items: groups[g] };
          });
        })
        .catch(function () { return SEED.skills; });
    });
  }

  function getExperience() {
    return ready().then(function (ok) {
      if (!ok) return SEED.experience;
      return sb
        .from('experience')
        .select('*')
        .order('sort_order', { ascending: true })
        .then(function (res) {
          if (res.error) throw res.error;
          var rows = res.data || [];
          if (!rows.length) return SEED.experience;
          return rows.map(function (r) {
            return {
              role: r.role,
              org: r.organization,
              location: r.location || '',
              year: r.period || '',
              kind: r.kind || '',
              points: r.highlights || [],
              technologies: r.technologies || [],
            };
          });
        })
        .catch(function () { return SEED.experience; });
    });
  }

  /* ---------------- REALTIME ---------------- */
  var realtimeChannel = null;
  function subscribeRealtime() {
    if (!sbReady) return null;
    try {
      realtimeChannel = sb
        .channel('archive-public')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'public_metrics' },
          function () { emit('finance', null); }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'projects' },
          function () { emit('projects', null); }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'builder_logs' },
          function () { emit('logs', null); }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'playlists' },
          function () { emit('music', null); }
        )
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'tracks' },
          function () { emit('music', null); }
        )
        .subscribe();
    } catch (e) {
      console.warn('[archive] realtime subscribe failed:', e.message);
    }
    return realtimeChannel;
  }

  /* ---------------- EVENTS ---------------- */
  function on(evt, fn) {
    (listeners[evt] = listeners[evt] || []).push(fn);
  }

  window.ArchiveData = {
    init: initSupabase,
    isConnected: isConnected,
    whenReady: ready,
    semester: currentSemester,
    getClient: function () { return sb; },
    getProjects: getProjects,
    getLogs: getLogs,
    getMetrics: getPublicMetrics,
    getSettings: getSettings,
    getPlaylists: getPlaylists,
    getProfile: getProfile,
    getSkills: getSkills,
    getExperience: getExperience,
    subscribeRealtime: subscribeRealtime,
    on: on,
    emit: emit,
    SEED: SEED,
    CFG: CFG,
  };
})();
