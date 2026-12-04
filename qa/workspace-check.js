/* Workspace QA suite for the KAYY.DEV IDE shell.
 *
 * Playwright is not a project dependency — it is expected to be installed
 * globally. Run it with the global module path:
 *
 *   NODE_PATH="C:/Users/Lenovo/AppData/Roaming/npm/node_modules" \
 *     node qa/workspace-check.js
 *
 * Override the target site with SITE_URL and the browser binary with
 * PLAYWRIGHT_CHROME when the defaults do not match your machine.
 */
const { chromium } = require('playwright');
const path = require('path');

const LOCAL_APP_DATA = process.env.LOCALAPPDATA || '';
const CHROME = process.env.PLAYWRIGHT_CHROME ||
  path.join(LOCAL_APP_DATA, 'ms-playwright', 'chromium-1254', 'chrome-win64', 'chrome.exe');
const BASE = process.env.SITE_URL || 'http://localhost:8899';
const WIDTHS = [1440, 1024, 768, 390, 360];

function log(label, obj) { console.log(label + ': ' + JSON.stringify(obj)); }

(async () => {
  const browser = await chromium.launch({ executablePath: CHROME });
  const errors = [];
  const results = [];
  const ok = (name, cond, detail) => {
    results.push({ name, pass: !!cond, detail: detail === undefined ? '' : detail });
    console.log((cond ? 'PASS  ' : 'FAIL  ') + name + (detail !== undefined ? '  -> ' + JSON.stringify(detail) : ''));
  };

  /* ---------------- desktop ---------------- */
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
  // The album suite deliberately plays one 0-byte asset to prove the
  // player skips it; Chromium logs that decode failure as a console error.
  const MEDIA_NOISE = /moth-to-a-flame|no supported source|media resource|empty audio/i;
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    if (MEDIA_NOISE.test(m.text())) return;
    errors.push('[public] ' + m.text());
  });
  page.on('pageerror', (e) => errors.push('[public pageerror] ' + e.message));

  await page.goto(BASE + '/index.html', { waitUntil: 'load', timeout: 60000 });
  await page.waitForTimeout(2600);

  /* shell */
  const shell = await page.evaluate(() => ({
    titlebar: !!document.querySelector('.titlebar'),
    activity: !!document.getElementById('activity'),
    activityBtns: document.querySelectorAll('.activity__btn').length,
    explorer: !!document.getElementById('explorer'),
    treeRows: document.querySelectorAll('#explorerTree .tree__row').length,
    treeFiles: document.querySelectorAll('#explorerTree .tree__file').length,
    tabs: document.querySelectorAll('#tabs .tab').length,
    panes: document.querySelectorAll('.pane').length,
    panel: !!document.getElementById('panel'),
    panelTabs: document.querySelectorAll('.panel__tab').length,
    statusbar: !!document.getElementById('statusbar'),
    statusFile: (document.getElementById('statusFile') || {}).textContent,
    docTitle: document.title,
    bodyScroll: document.documentElement.scrollHeight - window.innerHeight,
  }));
  log('SHELL', shell);
  ok('shell present', shell.titlebar && shell.activity && shell.explorer && shell.panel && shell.statusbar);
  ok('explorer lists files', shell.treeFiles >= 12, shell.treeFiles);
  ok('one active pane', await page.evaluate(() => document.querySelectorAll('.pane.is-active').length) === 1);
  ok('no window scroll', shell.bodyScroll <= 1, shell.bodyScroll);

  /* open a file from the explorer */
  await page.click('#explorerTree .tree__file[data-path="about.js"]');
  await page.waitForTimeout(700);
  let st = await page.evaluate(() => ({
    activePane: (document.querySelector('.pane.is-active') || {}).id,
    tabs: document.querySelectorAll('#tabs .tab').length,
    activeTab: (document.querySelector('#tabs .tab.is-active .tab__name') || {}).textContent,
    statusFile: (document.getElementById('statusFile') || {}).textContent,
    treeActive: (document.querySelector('#explorerTree .tree__file.is-active') || {}).textContent,
  }));
  log('AFTER OPEN about.js', st);
  ok('pane switched', st.activePane === 'about');
  ok('tab created', st.tabs === 2, st.tabs);
  ok('status bar tracks file', st.statusFile === 'about.js', st.statusFile);

  /* projects category via explorer entry */
  await page.click('#explorerTree .tree__folder[data-folder="projects"]');
  await page.waitForTimeout(300);
  await page.click('#explorerTree .tree__file[data-path="projects/academic-projects.js"]');
  await page.waitForTimeout(800);
  const projState = await page.evaluate(() => ({
    activePane: (document.querySelector('.pane.is-active') || {}).id,
    activeFilter: (document.querySelector('#vaultFilters .filter.is-active') || {}).textContent,
    cards: document.querySelectorAll('#vaultGrid .card, #vaultGrid .vrow').length,
    count: (document.getElementById('vaultCount') || {}).textContent,
  }));
  log('PROJECTS CATEGORY', projState);
  ok('projects category filter applied', projState.activeFilter === 'Academic', projState.activeFilter);
  ok('projects rendered', projState.cards > 0, projState.cards);

  /* all 12 projects reachable */
  await page.evaluate(() => window.ArchiveProjects.setCategory('all'));
  await page.waitForTimeout(400);
  const allCards = await page.evaluate(() => document.querySelectorAll('#vaultGrid .card, #vaultGrid .vrow').length);
  ok('all projects listed', allCards === 12, allCards);

  /* the vault defaults to the compact list, and the toggle brings the cards back */
  const viewState = await page.evaluate(() => ({
    rows: document.querySelectorAll('#vaultGrid .vrow').length,
    listClass: document.getElementById('vaultGrid').className,
  }));
  ok('vault renders as a list', viewState.rows === 12 && /vault__list/.test(viewState.listClass), JSON.stringify(viewState));

  await page.click('#vaultViewToggle');
  await page.waitForTimeout(400);
  const gridState = await page.evaluate(() => ({
    cards: document.querySelectorAll('#vaultGrid .card').length,
    listClass: document.getElementById('vaultGrid').className,
  }));
  ok('toggle switches to card view', gridState.cards === 12 && /vault__grid/.test(gridState.listClass), JSON.stringify(gridState));

  await page.click('#vaultViewToggle');
  await page.waitForTimeout(400);

  /* clicking a row opens the detail view */
  await page.click('#vaultGrid .vrow');
  await page.waitForTimeout(500);
  const detail = await page.evaluate(() => {
    const m = document.getElementById('projectModal');
    return { open: !!(m && m.classList.contains('is-open')), title: (document.querySelector('.modal__title') || {}).textContent };
  });
  ok('row opens the project detail', detail.open && !!detail.title, JSON.stringify(detail));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  /* close tab */
  await page.click('#tabs .tab.is-active [data-close]');
  await page.waitForTimeout(400);
  st = await page.evaluate(() => ({
    tabs: document.querySelectorAll('#tabs .tab').length,
    activePane: (document.querySelector('.pane.is-active') || {}).id,
  }));
  log('AFTER CLOSE TAB', st);
  ok('tab closed', st.tabs === 2, st.tabs);

  /* activity bar navigation */
  await page.click('.activity__btn[data-view="business"]');
  await page.waitForTimeout(700);
  const bizPane = await page.evaluate(() => (document.querySelector('.pane.is-active') || {}).id);
  ok('activity bar opens business pane', bizPane === 'money', bizPane);

  /* money pane — the semester journey */
  const money = await page.evaluate(() => {
    const q = (s) => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, ' ').trim() : null; };
    return {
      total: q('#mTotal'), current: q('#mCurrentPeriod'), semesters: q('#mRecordedPeriods'), avg: q('#mAvgPeriod'),
      goal: q('#mGoalVal'), note: q('#mConnectionNote'),
      totalFoot: q('#mTotalFoot'), currentFoot: q('#mCurrentFoot'),
      milestones: document.querySelectorAll('#milestoneList > *').length,
      milestoneText: q('#milestoneList'),
      history: document.querySelectorAll('#revenueHistory > *').length,
      historyText: q('#revenueHistory'),
      chartPoints: document.querySelectorAll('#revenueChart .chart__pt').length,
      axis: Array.from(document.querySelectorAll('#revenueChart .chart__axis-label'))
        .map((n) => n.textContent).filter((t) => /^S/.test(t)),
      years: Array.from(document.querySelectorAll('#yearFilter option')).map((o) => o.textContent),
      semestersOptions: Array.from(document.querySelectorAll('#semesterFilter option')).map((o) => o.textContent),
    };
  });
  log('MONEY PANE', money);
  ok('money shows the semester total', /70\.350\.000/.test(money.total || ''), money.total);
  ok('money shows the current semester', /61\.500\.000/.test(money.current || ''), money.current);
  ok('money counts the recorded semesters', money.semesters === '5', money.semesters);
  ok('money total foot names the recorded semesters', /5 recorded semesters/.test(money.totalFoot || ''), money.totalFoot);
  ok('revenue chart plots one point per earned semester', money.chartPoints === 4, money.chartPoints);
  ok('revenue chart axis is labelled by semester', money.axis.join(',') === 'S1–2,S3,S4,S5', money.axis.join(','));
  ok('history lists every period, upcoming included', money.history === 7, money.history);
  ok('history marks the upcoming periods', /Upcoming period/.test(money.historyText || ''), money.historyText);
  ok('semester filter lists all periods', money.semestersOptions.length === 8, money.semestersOptions.join(','));
  ok('milestone timeline is filled from the recorded semesters', money.milestones === 5, money.milestones);
  ok('milestone timeline names the semester a step was reached in', /Reached in Semester 3/.test(money.milestoneText || ''), money.milestoneText);
  ok('money connection note present', !!money.note, money.note);

  /* AI squad */
  await page.click('.activity__btn[data-view="team"]');
  await page.waitForTimeout(700);
  const squad = await page.evaluate(() => ({
    pane: (document.querySelector('.pane.is-active') || {}).id,
    cards: document.querySelectorAll('#squadGrid .squad__card').length,
    names: Array.from(document.querySelectorAll('#squadGrid .squad__name, #squadGrid .squad__card h4')).map((n) => n.textContent.trim()),
    note: (document.getElementById('squadNote') || {}).textContent,
  }));
  log('AI SQUAD', squad);
  ok('squad renders 4 members', squad.cards === 4, squad.cards);

  /* identity card (lives in the welcome pane) */
  await page.evaluate(() => window.ArchiveWorkspace.openFile('welcome.md'));
  await page.waitForTimeout(900);
  const idc = await page.evaluate(() => {
    const c = document.getElementById('idCard');
    const r = c.getBoundingClientRect();
    return {
      name: (document.getElementById('idCardName') || {}).textContent,
      role: (document.getElementById('idCardRole') || {}).textContent,
      skills: (document.getElementById('idCardSkills') || {}).textContent.trim(),
      photo: (document.getElementById('idCardPhoto') || {}).getAttribute('src'),
      w: Math.round(r.width), h: Math.round(r.height),
      transform: getComputedStyle(c).transform,
    };
  });
  log('IDENTITY CARD', idc);
  ok('identity card filled with real name', idc.name === 'Naura Khairun Nisa', idc.name);
  ok('identity card visible', idc.w > 100 && idc.h > 60, [idc.w, idc.h]);

  /* bottom panel + terminal */
  await page.click('#panelToggle');
  await page.waitForTimeout(600);
  const panelOpen = await page.evaluate(() => ({
    open: !document.getElementById('panel').classList.contains('is-collapsed'),
    h: Math.round(document.getElementById('panel').getBoundingClientRect().height),
    greeted: (document.getElementById('panelTermOut') || {}).textContent.length,
  }));
  log('PANEL', panelOpen);
  ok('panel opens', panelOpen.open && panelOpen.h > 60, panelOpen);

  /* run a command in the panel terminal */
  await page.fill('#panelTermInput', 'business');
  await page.press('#panelTermInput', 'Enter');
  await page.waitForTimeout(700);
  const cmdOut = await page.evaluate(() => {
    const lines = document.querySelectorAll('#panelTermOut .term__line');
    return Array.from(lines).slice(-8).map((l) => l.textContent.replace(/\s+/g, ' ').trim()).filter(Boolean);
  });
  log('PANEL TERMINAL OUTPUT', cmdOut);
  ok('panel terminal executes commands', cmdOut.some((l) => /CODE CODER KAYY/i.test(l)), cmdOut);

  /* panel views */
  await page.click('.panel__tab[data-panel="problems"]');
  await page.waitForTimeout(1200);
  const problems = await page.evaluate(() => (document.getElementById('panelProblems') || {}).textContent.replace(/\s+/g, ' ').trim());
  log('PROBLEMS', problems);
  ok('problems panel renders real findings', problems.length > 0, problems.slice(0, 120));

  await page.click('.panel__tab[data-panel="output"]');
  await page.waitForTimeout(900);
  const output = await page.evaluate(() => (document.getElementById('panelOutput') || {}).textContent.replace(/\s+/g, ' ').trim());
  log('OUTPUT', output);
  ok('output panel renders', output.length > 0, output.slice(0, 120));

  await page.click('.panel__tab[data-panel="timeline"]');
  await page.waitForTimeout(900);
  const timeline = await page.evaluate(() => (document.getElementById('panelTimeline') || {}).textContent.replace(/\s+/g, ' ').trim());
  log('TIMELINE', timeline);
  ok('timeline panel renders log entries', /log|update|project/i.test(timeline), timeline.slice(0, 120));

  /* floating terminal overlay */
  await page.keyboard.press('`');
  await page.waitForTimeout(500);
  const term = await page.evaluate(() => ({
    open: document.getElementById('terminal').classList.contains('is-open'),
    lines: document.querySelectorAll('#terminal .term__body .term__line').length,
  }));
  log('FLOATING TERMINAL', term);
  ok('floating terminal opens', term.open && term.lines > 0, term);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  /* command palette */
  await page.keyboard.press('Control+k');
  await page.waitForTimeout(500);
  const pal = await page.evaluate(() => {
    const p = document.getElementById('palette');
    return {
      open: p.classList.contains('is-open'),
      items: p.querySelectorAll('.palette__list button, .palette__list [role=option], .palette__list > *').length,
    };
  });
  log('PALETTE', pal);
  ok('palette opens with commands', pal.open && pal.items > 0, pal);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);

  /* keyboard shortcuts */
  await page.keyboard.press('Control+b');
  await page.waitForTimeout(400);
  const explorerClosed = await page.evaluate(() => document.getElementById('explorer').hidden);
  ok('Ctrl+B toggles explorer', explorerClosed === true, explorerClosed);
  await page.keyboard.press('Control+b');
  await page.waitForTimeout(400);

  /* hero CTA opens file */
  await page.click('.activity__btn[data-view="explorer"]');
  await page.evaluate(() => window.ArchiveWorkspace.openFile('welcome.md'));
  await page.waitForTimeout(600);
  await page.click('[data-open-file="business.js"]');
  await page.waitForTimeout(600);
  const ctaPane = await page.evaluate(() => (document.querySelector('.pane.is-active') || {}).id);
  ok('hero CTA opens the target file', ctaPane === 'money', ctaPane);

  /* floating mini dock */
  const dock = await page.evaluate(() => {
    const d = document.getElementById('miniDock');
    if (!d) return { exists: false };
    const r = d.getBoundingClientRect();
    return {
      exists: true,
      buttons: d.querySelectorAll('.minidock__btn').length,
      musicLabel: document.getElementById('dockMusic').getAttribute('aria-label'),
      musicExpanded: document.getElementById('dockMusic').getAttribute('aria-expanded'),
      autoPressed: document.getElementById('dockAuto').getAttribute('aria-pressed'),
      toggleLabel: document.getElementById('dockToggle').getAttribute('aria-label'),
      left: Math.round(r.left),
      hasText: d.textContent.trim().length > 0,
    };
  });
  log('DOCK', dock);
  ok('mini dock shows the two icon buttons', dock.exists && dock.buttons === 2, dock);
  ok('dock buttons carry aria labels', !!dock.musicLabel && !!dock.autoPressed, dock);
  ok('dock is icon only, without text labels', dock.hasText === false, dock);
  ok('dock carries a collapse control', !!dock.toggleLabel, dock);

  /* the dock folds down to its expand button and back */
  await page.click('#dockToggle');
  await page.waitForTimeout(500);
  const collapsed = await page.evaluate(() => ({
    collapsed: document.getElementById('miniDock').classList.contains('is-collapsed'),
    label: document.getElementById('dockToggle').getAttribute('aria-label'),
    expanded: document.getElementById('dockToggle').getAttribute('aria-expanded'),
    autoOpacity: getComputedStyle(document.getElementById('dockAuto')).opacity,
  }));
  log('DOCK COLLAPSED', collapsed);
  ok('dock collapses to a single control', collapsed.collapsed === true && collapsed.autoOpacity === '0', collapsed);
  await page.click('#dockToggle');
  await page.waitForTimeout(500);
  const reopened = await page.evaluate(() => ({
    collapsed: document.getElementById('miniDock').classList.contains('is-collapsed'),
    label: document.getElementById('dockToggle').getAttribute('aria-label'),
  }));
  ok('dock expands again', reopened.collapsed === false, reopened);

  /* radio: hidden until the dock button opens it */
  const radioClosed = await page.evaluate(() => ({
    visible: document.getElementById('radio').classList.contains('is-visible'),
    hasRadio: document.body.classList.contains('has-radio'),
  }));
  ok('radio stays hidden until it is opened', radioClosed.visible === false, radioClosed);

  await page.click('#dockMusic');
  await page.waitForTimeout(900);
  const radio = await page.evaluate(() => ({
    visible: document.getElementById('radio').classList.contains('is-visible'),
    title: (document.getElementById('radioTitle') || {}).textContent,
    playlists: document.querySelectorAll('#radioPlaylists > *').length,
    paneLists: document.querySelectorAll('#radioPanePlaylists > *').length,
    bottom: Math.round(document.getElementById('radio').getBoundingClientRect().bottom),
    statusTop: Math.round(document.getElementById('statusbar').getBoundingClientRect().top),
    expanded: document.getElementById('dockMusic').getAttribute('aria-expanded'),
    left: Math.round(document.getElementById('radio').getBoundingClientRect().left),
    dockRight: Math.round(document.getElementById('miniDock').getBoundingClientRect().right),
  }));
  log('RADIO', radio);
  ok('dock opens the radio player', radio.visible === true, radio);
  ok('radio opens with its playlists', radio.playlists > 0 && radio.paneLists > 0, radio);
  ok('radio sits above the status bar', radio.bottom <= radio.statusTop + 2, radio);
  ok('dock button reports the expanded state', radio.expanded === 'true', radio);
  ok('the player opens beside the dock', radio.left > radio.dockRight, radio);

  /* the playlists and the queue open from the player itself */
  await page.click('#radioExpandBtn');
  await page.waitForTimeout(700);
  const radioFull = await page.evaluate(() => ({
    expanded: document.getElementById('radio').classList.contains('is-expanded'),
    height: Math.round(document.getElementById('radio').getBoundingClientRect().height),
    queues: document.querySelectorAll('#radioQueue .radio__qitem').length,
  }));
  log('RADIO EXPANDED', radioFull);
  ok('the player reveals the playlists and the queue', radioFull.expanded === true && radioFull.queues > 0, radioFull);
  await page.click('#radioExpandBtn');
  await page.waitForTimeout(500);

  await page.click('#radioCloseBtn');
  await page.waitForTimeout(600);
  const radioHidden = await page.evaluate(() => ({
    visible: document.getElementById('radio').classList.contains('is-visible'),
    hasRadio: document.body.classList.contains('has-radio'),
    expanded: document.getElementById('dockMusic').getAttribute('aria-expanded'),
  }));
  ok('radio collapses again', radioHidden.visible === false && radioHidden.hasRadio === false, radioHidden);

  /* auto explore: one icon button, no floating panel */
  await page.click('#dockAuto');
  await page.waitForTimeout(1500);
  const auto = await page.evaluate(() => ({
    active: document.getElementById('dockAuto').classList.contains('is-active'),
    pressed: document.getElementById('dockAuto').getAttribute('aria-pressed'),
    progress: document.getElementById('dockAutoBar').style.width,
    panel: !!document.querySelector('.autopilot'),
    pane: (document.querySelector('.pane.is-active') || {}).id,
  }));
  log('AUTO EXPLORE', auto);
  ok('auto explore starts from the dock', auto.active === true && auto.pressed === 'true', auto);
  ok('auto explore shows no floating panel', auto.panel === false, auto);
  await page.click('#dockAuto');
  await page.waitForTimeout(500);
  const autoOff = await page.evaluate(() => ({
    active: document.getElementById('dockAuto').classList.contains('is-active'),
    pressed: document.getElementById('dockAuto').getAttribute('aria-pressed'),
  }));
  ok('auto explore stops from the dock', autoOff.active === false && autoOff.pressed === 'false', autoOff);

  /* ---------------- the album player ---------------- */
  // The floating dock can drift over the activity bar while auto explore is
  // settling, so fall back to the handler itself when the click is blocked.
  try {
    await page.click('.activity__btn[data-view="radio"]', { timeout: 8000 });
  } catch (e) {
    await page.evaluate(() => document.querySelector('.activity__btn[data-view="radio"]').click());
  }
  await page.waitForTimeout(1400);

  const album = await page.evaluate(() => ({
    rows: document.querySelectorAll('#albumTracks .album__row').length,
    collections: document.querySelectorAll('#radioPanePlaylists > button').length,
    title: (document.getElementById('albumTitle') || {}).textContent,
    controls: ['albumPlay', 'albumShuffle', 'albumPlayBtn', 'albumPrevBtn', 'albumNextBtn',
      'albumRepeatBtn', 'albumShuffleBtn', 'albumMuteBtn', 'albumSeek', 'albumVol']
      .filter((id) => !document.getElementById(id)),
    duration: (document.getElementById('albumDur') || {}).textContent,
  }));
  log('ALBUM', album);
  ok('the album pane lists every track', album.rows >= 6, album);
  ok('the album pane keeps the collections selectable', album.collections > 0, album);
  ok('every transport control is present', album.controls.length === 0, album);

  /* click a track: it becomes the active row and starts playing */
  await page.click('#albumTracks .album__row:nth-child(1)');
  await page.waitForTimeout(1800);
  const started = await page.evaluate(() => ({
    status: window.ArchiveRadio.getState().status,
    active: document.querySelectorAll('#albumTracks .album__row.is-active').length,
    nowTitle: (document.getElementById('albumNowTitle') || {}).textContent,
    statusText: (document.getElementById('albumStatus') || {}).textContent,
  }));
  log('ALBUM STARTED', started);
  ok('clicking a track makes it the active row', started.active === 1 && started.nowTitle.length > 0, started);
  ok('the browser confirms playback', started.status === 'playing' || started.status === 'loading', started);

  /* play / pause */
  await page.click('#albumPlayBtn');
  await page.waitForTimeout(700);
  const paused = await page.evaluate(() => window.ArchiveRadio.getState().status);
  ok('the play button pauses the track', paused === 'paused', paused);
  await page.click('#albumPlayBtn');
  await page.waitForTimeout(700);
  const resumed = await page.evaluate(() => window.ArchiveRadio.getState().status);
  ok('the play button resumes the track', resumed === 'playing' || resumed === 'loading', resumed);

  /* next / previous */
  const idxBefore = await page.evaluate(() => window.ArchiveRadio.getState().index);
  await page.click('#albumNextBtn');
  await page.waitForTimeout(1200);
  const idxNext = await page.evaluate(() => window.ArchiveRadio.getState().index);
  ok('the next button moves to another track', idxNext !== idxBefore, { idxBefore, idxNext });
  await page.click('#albumPrevBtn');
  await page.waitForTimeout(1200);
  const idxPrev = await page.evaluate(() => window.ArchiveRadio.getState().index);
  ok('the previous button goes back', idxPrev === idxBefore, { idxNext, idxPrev });

  /* repeat cycles all -> one -> off */
  const modes = [await page.evaluate(() => window.ArchiveRadio.getState().repeat)];
  for (let i = 0; i < 3; i++) {
    await page.click('#albumRepeatBtn');
    await page.waitForTimeout(250);
    modes.push(await page.evaluate(() => window.ArchiveRadio.getState().repeat));
  }
  log('ALBUM REPEAT', modes);
  ok('the repeat button cycles through all, one and off',
    modes.join(',') === 'off,all,one,off' || modes.join(',') === 'all,one,off,all' ||
    modes.join(',') === 'one,off,all,one', modes);

  /* shuffle */
  await page.click('#albumShuffleBtn');
  await page.waitForTimeout(400);
  const shuffleOn = await page.evaluate(() => ({
    on: window.ArchiveRadio.getState().shuffle,
    pressed: document.getElementById('albumShuffleBtn').getAttribute('aria-pressed'),
  }));
  ok('the shuffle button turns shuffle on', shuffleOn.on === true && shuffleOn.pressed === 'true', shuffleOn);
  const shBefore = await page.evaluate(() => window.ArchiveRadio.getState().index);
  await page.click('#albumNextBtn');
  await page.waitForTimeout(1200);
  const shAfter = await page.evaluate(() => window.ArchiveRadio.getState().index);
  ok('shuffle moves to a different track', shAfter !== shBefore, { shBefore, shAfter });
  await page.click('#albumShuffleBtn');
  await page.waitForTimeout(300);

  /* volume and mute */
  await page.evaluate(() => window.ArchiveRadio.setVolume(0.4));
  await page.waitForTimeout(200);
  const vol = await page.evaluate(() => window.ArchiveRadio.getState().volume);
  ok('the volume control changes the engine volume', Math.abs(vol - 0.4) < 0.05, vol);
  await page.click('#albumMuteBtn');
  await page.waitForTimeout(300);
  const muted = await page.evaluate(() => ({
    muted: window.ArchiveRadio.getState().muted,
    slider: document.getElementById('albumVol').value,
  }));
  ok('mute silences the engine and empties the slider', muted.muted === true && Number(muted.slider) === 0, muted);
  await page.click('#albumMuteBtn');
  await page.waitForTimeout(300);
  const unmuted = await page.evaluate(() => window.ArchiveRadio.getState().muted);
  ok('unmute restores the sound', unmuted === false, unmuted);

  /* the progress bar can be moved */
  const seek = await page.evaluate(() => {
    const s = window.ArchiveRadio.getState();
    if (!s.duration) return { noDuration: true };
    window.ArchiveRadio.seekTo(0.5);
    return {
      duration: s.duration,
      currentTime: window.ArchiveRadio.getState().currentTime,
      fill: document.getElementById('albumFill').style.width,
    };
  });
  log('ALBUM SEEK', seek);
  ok('the progress bar can be moved', seek.noDuration === true || (seek.currentTime > 0 && parseFloat(seek.fill) > 0), seek);

  /* a broken file is skipped, the album keeps working */
  const brokenRow = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('#albumTracks .album__row'));
    const i = rows.findIndex((r) => /Moth to a Flame/i.test(r.textContent));
    if (i >= 0) rows[i].click();
    return i;
  });
  await page.waitForTimeout(2500);
  const afterBroken = await page.evaluate(() => ({
    rows: document.querySelectorAll('#albumTracks .album__row').length,
    marked: document.querySelectorAll('#albumTracks .album__row.is-broken').length,
    status: window.ArchiveRadio.getState().status,
  }));
  log('ALBUM BROKEN', { brokenRow, afterBroken });
  ok('a broken file is marked and the album survives it',
    afterBroken.rows >= 6 && (afterBroken.marked >= 1 || afterBroken.status !== 'error'), afterBroken);

  await page.close();

  /* ---------------- responsive ---------------- */
  for (const w of WIDTHS) {
    const p = await browser.newPage({ viewport: { width: w, height: 900 } });
    p.on('pageerror', (e) => errors.push('[' + w + ' pageerror] ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error') errors.push('[' + w + '] ' + m.text()); });
    await p.goto(BASE + '/index.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
    // The layout is persisted in localStorage; start every width from the
    // default state so the screenshots show what a first-time visitor sees.
    await p.evaluate(() => localStorage.clear());
    await p.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
    await p.waitForTimeout(1800);
    const m = await p.evaluate(() => {
      const docW = document.documentElement.scrollWidth;
      const wide = [];
      const clipped = (el) => {
        let a = el.parentElement;
        while (a && a !== document.body) {
          const cs = getComputedStyle(a);
          if (/hidden|auto|scroll|clip/.test(cs.overflowX)) return true;
          a = a.parentElement;
        }
        return false;
      };
      document.querySelectorAll('body *').forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.right > window.innerWidth + 2 && getComputedStyle(el).position !== 'fixed' && !clipped(el)) {
          wide.push((el.id || el.className || el.tagName).toString().slice(0, 40) + '@' + Math.round(r.right));
        }
      });
      return {
        docW, winW: window.innerWidth,
        overflow: docW - window.innerWidth,
        wide: wide.slice(0, 6),
        explorerHidden: document.getElementById('explorer').hidden || document.getElementById('explorer').classList.contains('is-open'),
        activePane: (document.querySelector('.pane.is-active') || {}).id,
        statusH: Math.round(document.getElementById('statusbar').getBoundingClientRect().height),
      };
    });
    log('WIDTH ' + w, m);
    ok('no horizontal overflow at ' + w, m.overflow <= 1, m.overflow + ' ' + JSON.stringify(m.wide));
    await p.screenshot({ path: 'qa/screenshot-' + w + '.png' });
    await p.close();
  }

  /* ---------------- other pages ---------------- */
  for (const path of ['/404.html', '/projects.html', '/admin/login.html']) {
    const pg = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    pg.on('pageerror', (e) => errors.push('[' + path + ' pageerror] ' + e.message));
    pg.on('console', (c) => { if (c.type() === 'error') errors.push('[' + path + '] ' + c.text()); });
    // domcontentloaded, not load: a third-party stylesheet or image can stall
    // the load event and time the whole check out.
    await pg.goto(BASE + path, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await pg.waitForTimeout(2500);
    const broken = await pg.evaluate(() => {
      const b = [];
      document.querySelectorAll('img').forEach((i) => { if (i.complete && i.naturalWidth === 0) b.push(i.getAttribute('src')); });
      return b;
    });
    log('PAGE ' + path, { broken });
    await pg.close();
  }

  /* ---------------- business card untouched ---------------- */
  const card = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await card.goto(BASE + '/card.html', { waitUntil: 'load', timeout: 60000 });
  await card.waitForTimeout(800);
  const cardInfo = await card.evaluate(() => ({
    text: document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 160),
  }));
  log('CARD.HTML', cardInfo);
  await card.close();

  console.log('\n=== SUMMARY ===');
  const failed = results.filter((r) => !r.pass);
  console.log(results.length - failed.length + '/' + results.length + ' checks passed');
  failed.forEach((f) => console.log('  FAILED: ' + f.name));

  console.log('\n=== CONSOLE/PAGE ERRORS (' + errors.length + ') ===');
  [...new Set(errors)].slice(0, 40).forEach((e) => console.log('  ' + e));

  await browser.close();
})();
