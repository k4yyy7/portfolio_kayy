/* ============================================================
   THE BLACK ARCHIVE — music.js
   Coding Radio: one playback engine for the whole site.

   The floating mini player (the dock) and the album pane of the
   Coding Radio section are two views of the same engine, so the site
   owns exactly one <audio> element and only one track can ever play.

   Rules honoured:
   - Never autoplay (browsers block it anyway).
   - A track that cannot be loaded is skipped, never fatal.
   - Local MP3s are referenced by repo-relative path.
   ============================================================ */

(function () {
  'use strict';

  var D = window.ArchiveData;
  var STORAGE_KEY = 'archive.radio.v1';
  var ALBUM_ID = '__album__';
  var ALBUM_NAME = "Kayy's Album";

  var state = {
    playlists: [],
    playlist: -1,        // index of the selected playlist (-1 = the album)
    collectionId: ALBUM_ID,
    index: -1,           // index of the track inside the current collection
    playing: false,
    loading: false,
    status: 'idle',      // idle | loading | playing | paused | ended | blocked
    shuffle: false,
    repeat: 'all',       // all | one | off
    volume: 0.7,
    muted: false,
    duration: 0,
    currentTime: 0,
    failed: false,
    failedSkipped: {},
    durations: {},       // src -> seconds, learned from the file itself
    shuffleBag: [],      // tracks still to come in shuffle mode
    shufflePast: [],     // tracks already played in shuffle mode
    playlistSig: null,
    open: false,
  };

  var audio = null;
  var els = {};

  function $(id) { return document.getElementById(id); }

  /* ---------------- ENGINE EVENTS ---------------- */
  /* The album pane listens to these instead of touching the audio
     element itself, so both views stay in sync. */
  var listeners = [];
  function on(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }
  function emit(evt, payload) {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](evt, payload || {}); }
      catch (e) { /* a broken listener must never stop the music */ }
    }
  }

  /* ---------------- PERSIST ---------------- */
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        collectionId: state.collectionId,
        trackId: currentTrack() ? currentTrack().id || currentTrack().src : null,
        volume: state.volume,
        shuffle: state.shuffle,
        repeat: state.repeat,
      }));
    } catch (e) { /* private mode */ }
  }
  function loadSaved() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (typeof s.volume === 'number') state.volume = s.volume;
      if (typeof s.shuffle === 'boolean') state.shuffle = s.shuffle;
      if (s.repeat === 'all' || s.repeat === 'one' || s.repeat === 'off') state.repeat = s.repeat;
      state._savedCollection = s.collectionId;
      state._savedTrack = s.trackId;
    } catch (e) { /* ignore */ }
  }

  /* ---------------- COLLECTIONS ---------------- */
  /* The album is every track that exists, in the order the playlists
     are listed. The playlists stay selectable as smaller collections. */
  function albumCollection() {
    var tracks = [];
    state.playlists
      .slice()
      .sort(function (a, b) { return (a.position || 0) - (b.position || 0); })
      .forEach(function (p) {
        (p.tracks || []).forEach(function (t) { tracks.push(t); });
      });
    return { id: ALBUM_ID, name: ALBUM_NAME, kind: 'Personal Album', tracks: tracks };
  }

  function collections() {
    var list = [albumCollection()];
    state.playlists
      .slice()
      .sort(function (a, b) { return (a.position || 0) - (b.position || 0); })
      .forEach(function (p) {
        list.push({ id: p.id, name: p.name, kind: 'Playlist', tracks: p.tracks || [] });
      });
    return list;
  }

  function currentCollection() {
    var list = collections();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === state.collectionId) return list[i];
    }
    return list[0];
  }

  function currentTrack() {
    var tracks = currentCollection().tracks;
    return tracks[state.index] || null;
  }

  function flatten() {
    return currentCollection().tracks.slice();
  }

  function trackKey(t) {
    return (t && (t.id || t.src)) || '';
  }

  /* ---------------- UI ---------------- */
  function renderWave() {
    if (!els.wave) return;
    var bars = '';
    for (var i = 0; i < 8; i++) bars += '<i></i>';
    els.wave.innerHTML = bars;
  }

  function renderNowPlaying() {
    var t = currentTrack();
    if (els.title) els.title.textContent = t ? t.title : 'No track selected';
    if (els.artist) els.artist.textContent = t ? [t.artist, t.album].filter(Boolean).join(' · ') : 'Coding Radio';
    if (els.art) {
      els.art.innerHTML = t && t.artwork
        ? '<img src="' + t.artwork + '" alt="">'
        : '<i data-lucide="music"></i>';
      if (window.lucide) window.lucide.createIcons();
    }
    updatePlayIcon();
    updateTimes();
    renderQueue();
    syncModes();
  }

  function updatePlayIcon() {
    if (!els.play) return;
    els.play.innerHTML = state.playing
      ? '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
  }

  function fmtTime(s) {
    if (!s || isNaN(s)) return '0:00';
    var m = Math.floor(s / 60);
    var sec = Math.floor(s % 60);
    return m + ':' + String(sec).padStart(2, '0');
  }

  function updateTimes() {
    if (els.cur) els.cur.textContent = fmtTime(state.currentTime);
    if (els.dur) els.dur.textContent = fmtTime(state.duration);
    if (els.fill) {
      var pct = state.duration > 0 ? (state.currentTime / state.duration) * 100 : 0;
      els.fill.style.width = pct + '%';
    }
  }

  function renderPlaylists() {
    renderPlaylistList(els.playlists);
  }

  function renderPlaylistList(container) {
    if (!container) return;
    var sorted = state.playlists.slice().sort(function (a, b) {
      return (a.position || 0) - (b.position || 0);
    });
    container.innerHTML = sorted.map(function (p, i) {
      var active = state.collectionId === p.id;
      return '<button class="' + (active ? 'is-active' : '') + '" data-i="' + i + '">' +
        esc(p.name) + ' <span style="opacity:.5">' + (p.tracks ? p.tracks.length : 0) + '</span></button>';
    }).join('');
    container.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        selectPlaylist(parseInt(b.getAttribute('data-i'), 10));
      });
    });
  }

  function renderQueue() {
    renderQueueList(els.queue);
  }

  function renderQueueList(container) {
    if (!container) return;
    var tracks = flatten();
    if (!tracks.length) {
      container.innerHTML = '<div class="palette__empty">No tracks in this playlist yet.</div>';
      return;
    }
    container.innerHTML = tracks.map(function (t, i) {
      return '<button class="radio__qitem' + (i === state.index ? ' is-current' : '') + '" data-i="' + i + '">' +
        '<span class="radio__qnum">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="radio__qtitle">' + esc(t.title) + '</span>' +
        '<span class="radio__qartist">' + esc(t.artist || '') + '</span>' +
        '</button>';
    }).join('');
    container.querySelectorAll('.radio__qitem').forEach(function (b) {
      b.addEventListener('click', function () {
        playIndex(parseInt(b.getAttribute('data-i'), 10));
      });
    });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---------------- PLAYBACK ---------------- */
  function ensureAudio() {
    if (audio) return audio;
    audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = state.volume;
    audio.muted = state.muted;

    audio.addEventListener('timeupdate', function () {
      state.currentTime = audio.currentTime;
      if (audio.duration && isFinite(audio.duration)) state.duration = audio.duration;
      updateTimes();
      emit('time', { currentTime: state.currentTime, duration: state.duration });
    });

    audio.addEventListener('loadedmetadata', function () {
      if (isFinite(audio.duration)) {
        state.duration = audio.duration;
        var src = audio.getAttribute('src');
        if (src) state.durations[src] = audio.duration;
        updateTimes();
        emit('time', { currentTime: state.currentTime, duration: state.duration });
        // The duration of the row just changed — the list shows it too.
        emit('list', { durations: state.durations });
      }
    });

    audio.addEventListener('play', function () {
      state.playing = true;
      state.loading = false;
      state.status = 'playing';
      els.root.classList.add('is-playing');
      updatePlayIcon();
      emit('status', { status: state.status, playing: true });
    });

    audio.addEventListener('pause', function () {
      state.playing = false;
      state.loading = false;
      // A pause that follows the end of a track keeps the "finished" state.
      if (state.status !== 'ended') state.status = 'paused';
      els.root.classList.remove('is-playing');
      updatePlayIcon();
      emit('status', { status: state.status, playing: false });
    });

    audio.addEventListener('waiting', function () {
      state.loading = true;
      emit('status', { status: 'loading', playing: state.playing });
    });

    audio.addEventListener('canplay', function () {
      state.loading = false;
      emit('status', { status: state.playing ? 'playing' : 'paused', playing: state.playing });
    });

    audio.addEventListener('ended', onEnded);

    audio.addEventListener('error', function () {
      // Ignore an error for a source that is no longer the current track.
      var cur = currentTrack();
      if (!cur || (audio.src && cur.src && audio.src.indexOf(cur.src.split('/').pop()) === -1)) return;
      state.failed = true;
      state.playing = false;
      state.loading = false;
      state.status = 'error';
      els.root.classList.remove('is-playing');
      updatePlayIcon();
      emit('status', { status: 'error', playing: false });
      var tracks = flatten();
      var broken = state.index >= 0 && state.index < tracks.length ? tracks[state.index] : null;
      if (!broken) return;
      // Mark the track as broken so it is never selected again, and move on
      // to the next playable one instead of stranding the player.
      state.failedSkipped[state.index] = true;
      emit('list', { failedSkipped: state.failedSkipped });
      if (window.ArchiveToast) {
        window.ArchiveToast('“' + broken.title + '” could not be loaded — skipping to the next track.', 'error');
      }
      skipBroken();
    });
    return audio;
  }

  /* Move to the next track that is not known to be broken. */
  function skipBroken() {
    var tracks = flatten();
    if (!tracks.length) return;
    if (tracks.length === 1) { renderNowPlaying(); return; }
    var i = state.index;
    for (var n = 0; n < tracks.length; n++) {
      i = (i + 1) % tracks.length;
      if (!state.failedSkipped[i]) { load(i, true); return; }
    }
    // Every track is broken — stop rather than loop forever.
    state.playing = false;
    state.status = 'ended';
    updatePlayIcon();
    emit('status', { status: state.status, playing: false });
  }

  function load(index, autoplay) {
    var tracks = flatten();
    if (!tracks.length) return;
    var target = Math.max(0, Math.min(index, tracks.length - 1));
    // Never land on a track that already failed to load; move on to the next
    // playable one so next/prev never strand the player on a dead file.
    if (state.failedSkipped[target] && tracks.length > 1) {
      for (var n = 0; n < tracks.length; n++) {
        var cand = (target + n + 1) % tracks.length;
        if (!state.failedSkipped[cand]) { target = cand; break; }
      }
    }
    if (state.index !== target) {
      state.index = target;
    }
    var t = tracks[state.index];
    var a = ensureAudio();
    // Assigning `src` already starts a fetch; calling `load()` on top of that
    // aborts the in-flight request (net::ERR_ABORTED) and starts a second one.
    // Only force a reload when the source has not changed.
    if (a.getAttribute('src') === t.src) a.load();
    else a.src = t.src;
    state.currentTime = 0;
    state.duration = t.duration || state.durations[t.src] || 0;
    state.failed = false;
    state.loading = true;
    state.status = 'loading';
    renderNowPlaying();
    save();
    emit('track', { track: t, index: state.index, collection: currentCollection() });
    if (autoplay) attemptPlay();
  }

  function attemptPlay() {
    var a = ensureAudio();
    // A finished track restarts from the top instead of ending again.
    if (a.ended) { try { a.currentTime = 0; } catch (e) { /* not seekable yet */ } }
    var p = a.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function (err) {
        state.loading = false;
        // A blocked autoplay is a different problem from a broken file:
        // the `error` event handles the broken-file case.
        var blocked = err && err.name === 'NotAllowedError';
        if (blocked) {
          state.playing = false;
          state.status = 'blocked';
          els.root.classList.remove('is-playing');
          updatePlayIcon();
          if (window.ArchiveToast) {
            window.ArchiveToast('Playback needs a click. Press play to start.', 'ok');
          }
        }
        emit('status', { status: state.status, playing: false });
      });
    }
  }

  function playIndex(i) { load(i, true); }

  /* Play a track by id, whichever collection it belongs to. */
  function playTrack(id) {
    var list = collections();
    for (var c = 0; c < list.length; c++) {
      var tracks = list[c].tracks || [];
      for (var i = 0; i < tracks.length; i++) {
        if (trackKey(tracks[i]) === id) {
          if (state.collectionId !== list[c].id) {
            state.collectionId = list[c].id;
            state.index = -1;
            state.shuffleBag = [];
            state.shufflePast = [];
          }
          load(i, true);
          return true;
        }
      }
    }
    return false;
  }

  function toggle() {
    if (!audio) { openPanel(); load(state.index < 0 ? 0 : state.index, true); return; }
    if (state.playing) { audio.pause(); }
    else {
      if (!audio.src) { openPanel(); load(state.index < 0 ? 0 : state.index, true); return; }
      openPanel();
      attemptPlay();
    }
  }

  /* The order the next track follows: the album order, or the shuffle
     bag when shuffle is on. -1 means there is nothing to play next. */
  function nextIndex() {
    var tracks = flatten();
    if (!tracks.length) return -1;
    if (state.shuffle) {
      if (tracks.length === 1) return 0;
      if (!state.shuffleBag.length) {
        // An empty bag means the round is over. With repeat off the album
        // is finished; otherwise a new round starts.
        if (state.repeat === 'off' && state.shufflePast.length > 1) return -1;
        state.shuffleBag = buildBag(tracks.length, state.index);
      }
      var idx = state.shuffleBag.shift();
      state.shufflePast.push(state.index);
      return idx;
    }
    var i = state.index + 1;
    if (i < tracks.length) return i;
    // Past the last track: repeat all wraps around, repeat off stops.
    if (state.repeat === 'all') return 0;
    return -1;
  }

  function prevIndex() {
    var tracks = flatten();
    if (!tracks.length) return -1;
    if (state.shuffle) {
      if (state.shufflePast.length) {
        var back = state.shufflePast.pop();
        state.shuffleBag.unshift(state.index);
        return back;
      }
      if (state.repeat !== 'all') return -1;
      return tracks.length - 1;
    }
    var i = state.index - 1;
    if (i >= 0) return i;
    if (state.repeat === 'all') return tracks.length - 1;
    return -1;
  }

  /* A bag of every track except the one that is playing, so shuffle never
     repeats the same track twice in a row while another one is available. */
  function buildBag(n, exclude) {
    var bag = [];
    for (var i = 0; i < n; i++) if (i !== exclude) bag.push(i);
    for (var j = bag.length - 1; j > 0; j--) {
      var k = Math.floor(Math.random() * (j + 1));
      var tmp = bag[j]; bag[j] = bag[k]; bag[k] = tmp;
    }
    return bag;
  }

  function next() {
    var i = nextIndex();
    if (i < 0) return;
    load(i, state.playing);
  }

  function prev() {
    var tracks = flatten();
    if (!tracks.length) return;
    // A track that is already running restarts from the top.
    if (audio && audio.currentTime > 3) { audio.currentTime = 0; return; }
    var i = prevIndex();
    if (i < 0) return;
    load(i, state.playing);
  }

  function onEnded() {
    if (state.repeat === 'one') {
      audio.currentTime = 0;
      attemptPlay();
      return;
    }
    var i = nextIndex();
    if (i < 0) {
      // Nothing follows and repeat is off — the album is finished.
      state.playing = false;
      state.loading = false;
      state.status = 'ended';
      els.root.classList.remove('is-playing');
      updatePlayIcon();
      emit('status', { status: state.status, playing: false });
      return;
    }
    load(i, true);
  }

  function selectCollection(id) {
    var list = collections();
    var found = null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) found = list[i];
    if (!found) return;
    state.collectionId = found.id;
    state.index = -1;
    state.shuffleBag = [];
    state.shufflePast = [];
    state.failedSkipped = {};
    state.playlist = -1;
    for (var j = 0; j < state.playlists.length; j++) {
      if (state.playlists[j].id === found.id) { state.playlist = j; break; }
    }
    renderPlaylists();
    var tracks = flatten();
    if (tracks.length) load(0, false);
    else renderNowPlaying();
    save();
    emit('collection', { collection: found });
  }

  function selectPlaylist(i) {
    var sorted = state.playlists.slice().sort(function (a, b) {
      return (a.position || 0) - (b.position || 0);
    });
    var p = sorted[i];
    if (!p) return;
    selectCollection(p.id);
  }

  function setVolume(v) {
    state.volume = Math.max(0, Math.min(1, v));
    if (audio) audio.volume = state.volume;
    if (els.vol) els.vol.value = String(state.volume);
    save();
    emit('mode', { volume: state.volume, muted: state.muted });
  }

  function toggleMute() {
    state.muted = !state.muted;
    if (audio) audio.muted = state.muted;
    emit('mode', { volume: state.volume, muted: state.muted });
    return state.muted;
  }

  function setShuffle(on) {
    state.shuffle = !!on;
    state.shuffleBag = [];
    state.shufflePast = state.index >= 0 ? [state.index] : [];
    syncModes();
    save();
    emit('mode', { shuffle: state.shuffle, repeat: state.repeat, volume: state.volume, muted: state.muted });
  }

  function setRepeat(mode) {
    if (mode !== 'all' && mode !== 'one' && mode !== 'off') return;
    state.repeat = mode;
    if (mode !== 'all') state.shuffleBag = [];
    syncModes();
    save();
    emit('mode', { shuffle: state.shuffle, repeat: state.repeat, volume: state.volume, muted: state.muted });
  }

  /* Keep the small icons of the dock in step with the engine. */
  function syncModes() {
    if (els.shuffle) {
      els.shuffle.classList.toggle('is-on', state.shuffle);
      els.shuffle.setAttribute('aria-pressed', state.shuffle ? 'true' : 'false');
    }
    if (els.repeat) {
      els.repeat.classList.toggle('is-on', state.repeat !== 'off');
      els.repeat.setAttribute('title', 'Repeat: ' + state.repeat);
      els.repeat.setAttribute('aria-pressed', state.repeat !== 'off' ? 'true' : 'false');
    }
    if (els.vol) els.vol.value = String(state.volume);
  }

  /* ---------------- SEEK ---------------- */
  function seekTo(ratio) {
    var r = Math.max(0, Math.min(1, ratio));
    var dur = audio && isFinite(audio.duration) ? audio.duration : state.duration;
    if (!dur) return;
    var to = r * dur;
    if (audio) {
      try { audio.currentTime = to; } catch (e) { return; }
    }
    state.currentTime = to;
    updateTimes();
    emit('time', { currentTime: state.currentTime, duration: dur });
  }

  /* ---------------- PANEL ---------------- */
  /* The player hides behind one icon in the floating mini dock. Opening it
     brings back the whole original interface, playlists and queue included. */
  function updateDockButton() {
    var btn = $('dockMusic');
    if (!btn) return;
    btn.classList.toggle('is-active', state.open);
    btn.setAttribute('aria-expanded', state.open ? 'true' : 'false');
    btn.setAttribute('aria-label', state.open ? 'Hide music player' : 'Show music player');
    btn.setAttribute('title', state.open ? 'Hide music player' : 'Music player');
  }

  function openPanel() {
    if (!els.root || state.open) return;
    state.open = true;
    // The player opens as the slim bar that sits next to the dock; the
    // playlists and the queue are one click away on the expand button.
    els.root.classList.add('is-visible');
    setDocked(false);
    syncLayout();
    updateDockButton();
  }

  function closePanel() {
    if (!els.root || !state.open) return;
    state.open = false;
    els.root.classList.remove('is-visible', 'is-expanded', 'is-docked');
    syncLayout();
    updateDockButton();
  }

  function togglePanel() {
    state.open ? closePanel() : openPanel();
  }

  /* ---------------- LAYOUT ---------------- */
  /* The player is fixed to the bottom of the viewport, so anything else
     anchored there (the floating buttons, the footer's last line) has to
     clear its measured height. The value is published as a CSS variable
     and updated whenever the player expands or the viewport changes. */
  function syncLayout() {
    if (!els.root) return;
    var visible = els.root.classList.contains('is-visible');
    var h = visible ? els.root.offsetHeight : 0;
    document.documentElement.style.setProperty('--radio-h', h + 'px');
    document.body.classList.toggle('has-radio', visible);
  }

  function watchLayout() {
    if (!els.root || typeof ResizeObserver === 'undefined') return;
    new ResizeObserver(syncLayout).observe(els.root);
    window.addEventListener('resize', syncLayout);
  }

  /* ---------------- DOCK ---------------- */
  /* The player is pinned to the bottom of the viewport, so on a long page it
     would sit on top of whatever is being read. It therefore slides out of
     the way while the reader scrolls down and returns the moment they scroll
     back up or reach for it.

     The workspace scrolls inside a pane rather than on the window, so the
     delta is measured on whichever element actually scrolled. */
  var dock = { y: 0, on: false };

  function setDocked(on) {
    if (!els.root || dock.on === on) return;
    dock.on = on;
    els.root.classList.toggle('is-docked', on);
  }

  function scrollY() {
    var pane = document.querySelector('.pane.is-active');
    if (pane) return pane.scrollTop;
    return window.scrollY || window.pageYOffset || 0;
  }

  function onScroll() {
    if (!els.root || !els.root.classList.contains('is-visible')) return;
    var y = scrollY();
    var delta = y - dock.y;
    dock.y = y;
    if (Math.abs(delta) < 6) return;
    if (els.root.classList.contains('is-expanded')) return;
    if (els.root.contains(document.activeElement)) return;
    if (delta > 0) setDocked(true);
    else setDocked(false);
  }

  function watchDock() {
    if (!els.root) return;
    dock.y = scrollY();
    // Scroll events do not bubble, so the listener is attached on the
    // document in its capture phase to catch every scrolling pane.
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    els.root.addEventListener('mouseenter', function () { setDocked(false); });
    els.root.addEventListener('click', function () { if (dock.on) setDocked(false); });
    document.addEventListener('mousemove', function (e) {
      if (dock.on && e.clientY > window.innerHeight - 40) setDocked(false);
    });
  }

  /* ---------------- INIT ---------------- */
  function init() {
    els.root = $('radio');
    if (!els.root) return;

    els.title = $('radioTitle');
    els.artist = $('radioArtist');
    els.art = $('radioArt');
    els.wave = $('radioWave');
    els.play = $('radioPlay');
    els.prev = $('radioPrev');
    els.nextBtn = $('radioNext');
    els.shuffle = $('radioShuffle');
    els.repeat = $('radioRepeat');
    els.seek = $('radioSeek');
    els.fill = $('radioFill');
    els.cur = $('radioCur');
    els.dur = $('radioDur');
    els.vol = $('radioVol');
    els.playlists = $('radioPlaylists');
    els.queue = $('radioQueue');
    els.expand = $('radioExpandBtn');
    els.close = $('radioCloseBtn');

    loadSaved();
    renderWave();
    watchLayout();
    watchDock();

    if (els.play) els.play.addEventListener('click', toggle);
    if (els.prev) els.prev.addEventListener('click', prev);
    if (els.nextBtn) els.nextBtn.addEventListener('click', next);
    if (els.shuffle) {
      els.shuffle.addEventListener('click', function () { setShuffle(!state.shuffle); });
    }
    if (els.repeat) {
      els.repeat.addEventListener('click', function () {
        setRepeat(state.repeat === 'all' ? 'one' : state.repeat === 'one' ? 'off' : 'all');
      });
    }
    if (els.seek) {
      els.seek.addEventListener('click', function (e) {
        var r = this.getBoundingClientRect();
        var pct = (e.clientX - r.left) / r.width;
        seekTo(pct);
      });
    }
    if (els.vol) {
      els.vol.value = String(state.volume);
      els.vol.addEventListener('input', function () { setVolume(parseFloat(this.value)); });
    }
    if (els.expand) {
      els.expand.addEventListener('click', function () {
        els.root.classList.toggle('is-expanded');
        // The expanded panel is taller; re-measure once the height settles.
        setTimeout(syncLayout, 480);
      });
    }
    if (els.close) {
      els.close.addEventListener('click', closePanel);
    }

    // The mini dock button opens and closes the player.
    var dockBtn = $('dockMusic');
    if (dockBtn) {
      dockBtn.addEventListener('click', togglePanel);
      updateDockButton();
    }

    document.addEventListener('keydown', function (e) {
      if (e.target.matches('input, textarea')) return;
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        toggle();
      }
    });

    loadPlaylists();
    // The first read can happen before Supabase is connected; refetch once
    // the client is live and whenever realtime pushes a playlist change.
    D.on('ready', loadPlaylists);
    D.on('music', loadPlaylists);
  }

  function loadPlaylists() {
    return D.getPlaylists().then(function (pls) {
      var next = (pls || []).filter(function (p) { return p; });
      if (!next.length) {
        next = [{ id: 'pl-coding-focus', name: 'Coding Radio', slug: 'coding-radio', position: 0, tracks: [] }];
      }

      // Rebuild the queue only when it actually changed, so a realtime
      // refresh never interrupts the track that is playing.
      var signature = next.map(function (p) {
        return p.name + ':' + (p.tracks || []).map(function (t) { return t.src; }).join(',');
      }).join('|');
      if (signature === state.playlistSig) return;
      state.playlistSig = signature;
      state.failedSkipped = {};

      state.playlists = next;

      // Restore the collection that was playing, or fall back to the album.
      var wanted = state._savedCollection;
      var known = false;
      collections().forEach(function (c) { if (c.id === wanted) known = true; });
      state.collectionId = known ? wanted : ALBUM_ID;
      state._savedCollection = state.collectionId;

      renderPlaylists();

      var tracks = flatten();
      var startIndex = -1;
      if (state._savedTrack) {
        startIndex = tracks.findIndex(function (t) {
          return (t.id && t.id === state._savedTrack) || t.src === state._savedTrack;
        });
      }
      if (startIndex >= 0) load(startIndex, false);
      else if (tracks.length) load(0, false);
      else renderNowPlaying();

      emit('list', { playlists: state.playlists, collection: currentCollection() });

      // The player only shows once it is opened from the dock; until then it
      // stays out of the way.
      els.root.classList.toggle('is-visible', state.open);
      dock.y = window.scrollY || window.pageYOffset || 0;
      syncLayout();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.ArchiveRadio = {
    /* legacy surface */
    toggle: toggle,
    next: next,
    prev: prev,
    open: openPanel,
    close: closePanel,
    togglePanel: togglePanel,
    toggleExpand: function () {
      if (!els.root) return;
      // With the player hidden, expanding means opening it.
      if (!state.open) { openPanel(); els.root.classList.add('is-expanded'); setTimeout(syncLayout, 480); return; }
      els.root.classList.toggle('is-expanded');
      setTimeout(syncLayout, 480);
    },
    state: state,

    /* engine surface — the album pane renders from this */
    on: on,
    getState: function () {
      return {
        playing: state.playing,
        loading: state.loading,
        status: state.status,
        shuffle: state.shuffle,
        repeat: state.repeat,
        volume: state.volume,
        muted: state.muted,
        currentTime: state.currentTime,
        duration: state.duration,
        index: state.index,
        track: currentTrack(),
        collection: currentCollection(),
        collections: collections(),
        failedSkipped: state.failedSkipped,
        durations: state.durations,
      };
    },
    getCollections: collections,
    selectCollection: selectCollection,
    playIndex: playIndex,
    playTrack: playTrack,
    seekTo: seekTo,
    setVolume: setVolume,
    toggleMute: toggleMute,
    setShuffle: setShuffle,
    setRepeat: setRepeat,
    currentTrack: currentTrack,
    currentCollection: currentCollection,
  };
})();
