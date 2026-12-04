/* ============================================================
   THE BLACK ARCHIVE — music.js
   Coding Radio: persistent mini-player, playlists, queue,
   shuffle/repeat, seek, volume, animated waveform.

   Rules honoured:
   - Never autoplay (browsers block it anyway).
   - Graceful failure if an audio file cannot load.
   - Local MP3s are referenced by repo-relative path.
   ============================================================ */

(function () {
  'use strict';

  var D = window.ArchiveData;
  var STORAGE_KEY = 'archive.radio.v1';

  var state = {
    playlists: [],
    playlist: 0,
    queue: [],
    index: -1,
    playing: false,
    shuffle: false,
    repeat: 'all', // all | one | off
    volume: 0.7,
    duration: 0,
    currentTime: 0,
    failed: false,
    failedSkipped: {},
    playlistSig: null,
    open: false,
  };

  var audio = null;
  var els = {};

  function $(id) { return document.getElementById(id); }

  /* ---------------- PERSIST ---------------- */
  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        playlist: state.playlist,
        trackId: currentTrack() ? currentTrack().id || currentTrack().src : null,
        volume: state.volume,
      }));
    } catch (e) { /* private mode */ }
  }
  function loadSaved() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      var s = JSON.parse(raw);
      if (typeof s.volume === 'number') state.volume = s.volume;
      state._savedPlaylist = s.playlist;
      state._savedTrack = s.trackId;
    } catch (e) { /* ignore */ }
  }

  /* ---------------- TRACKS ---------------- */
  function currentPlaylist() { return state.playlists[state.playlist]; }
  function currentTrack() {
    var pl = currentPlaylist();
    if (!pl) return null;
    return pl.tracks[state.index] || null;
  }

  function flatten() {
    var pl = currentPlaylist();
    return pl ? pl.tracks.slice() : [];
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
    // The Coding Radio pane shows the same playlists as the mini player.
    renderPlaylistList($('radioPanePlaylists'));
  }

  function renderPlaylistList(container) {
    if (!container) return;
    container.innerHTML = state.playlists.map(function (p, i) {
      return '<button class="' + (i === state.playlist ? 'is-active' : '') + '" data-i="' + i + '">' +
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
    renderQueueList($('radioPaneQueue'));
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

    audio.addEventListener('timeupdate', function () {
      state.currentTime = audio.currentTime;
      if (audio.duration && isFinite(audio.duration)) state.duration = audio.duration;
      updateTimes();
    });
    audio.addEventListener('loadedmetadata', function () {
      if (isFinite(audio.duration)) {
        state.duration = audio.duration;
        updateTimes();
      }
    });
    audio.addEventListener('play', function () {
      state.playing = true;
      els.root.classList.add('is-playing');
      updatePlayIcon();
    });
    audio.addEventListener('pause', function () {
      state.playing = false;
      els.root.classList.remove('is-playing');
      updatePlayIcon();
    });
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', function () {
      // Ignore an error for a source that is no longer the current track.
      var cur = currentTrack();
      if (!cur || (audio.src && cur.src && audio.src.indexOf(cur.src.split('/').pop()) === -1)) return;
      state.failed = true;
      state.playing = false;
      els.root.classList.remove('is-playing');
      updatePlayIcon();
      var tracks = flatten();
      var broken = state.index >= 0 && state.index < tracks.length ? tracks[state.index] : null;
      if (!broken) return;
      // Mark the track as broken so it is never selected again, and move on
      // to the next playable one instead of stranding the player.
      state.failedSkipped[state.index] = true;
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
    updatePlayIcon();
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
    state.index = target;
    var t = tracks[state.index];
    var a = ensureAudio();
    // Assigning `src` already starts a fetch; calling `load()` on top of that
    // aborts the in-flight request (net::ERR_ABORTED) and starts a second one.
    // Only force a reload when the source has not changed.
    if (a.getAttribute('src') === t.src) a.load();
    else a.src = t.src;
    state.currentTime = 0;
    state.duration = t.duration || 0;
    state.failed = false;
    renderNowPlaying();
    save();
    if (autoplay) attemptPlay();
  }

  function attemptPlay() {
    var a = ensureAudio();
    var p = a.play();
    if (p && typeof p.catch === 'function') {
      p.catch(function (err) {
        state.playing = false;
        els.root.classList.remove('is-playing');
        updatePlayIcon();
        // A blocked autoplay is a different problem from a broken file:
        // the `error` event handles the broken-file case.
        var blocked = err && err.name === 'NotAllowedError';
        if (blocked && !state.failed) {
          if (window.ArchiveToast) {
            window.ArchiveToast('Playback needs a click. Press play to start.', 'ok');
          }
        }
      });
    }
  }

  function playIndex(i) { load(i, true); }

  function toggle() {
    if (!audio) { openPanel(); load(state.index < 0 ? 0 : state.index, true); return; }
    if (state.playing) { audio.pause(); }
    else {
      if (!audio.src) { openPanel(); load(state.index < 0 ? 0 : state.index, true); return; }
      openPanel();
      attemptPlay();
    }
  }

  function next(auto) {
    var tracks = flatten();
    if (!tracks.length) return;
    if (state.shuffle) {
      var i = Math.floor(Math.random() * tracks.length);
      playIndex(i);
      return;
    }
    if (state.index + 1 < tracks.length) { load(state.index + 1, true); return; }
    if (state.repeat === 'all' && !auto) { load(0, true); return; }
    load(tracks.length - 1, false);
  }

  function prev() {
    var tracks = flatten();
    if (!tracks.length) return;
    if (audio && audio.currentTime > 3) { audio.currentTime = 0; return; }
    if (state.index > 0) { load(state.index - 1, true); return; }
    load(0, true);
  }
  function onEnded() {
    if (state.repeat === 'one') { audio.currentTime = 0; attemptPlay(); return; }
    next(true);
  }

  function selectPlaylist(i) {
    state.playlist = i;
    state.index = -1;
    renderPlaylists();
    var tracks = flatten();
    if (tracks.length) load(0, false);
    else renderNowPlaying();
    save();
  }

  function setVolume(v) {
    state.volume = Math.max(0, Math.min(1, v));
    if (audio) audio.volume = state.volume;
    if (els.vol) els.vol.value = String(state.volume);
    save();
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
    if (els.nextBtn) els.nextBtn.addEventListener('click', function () { next(false); });
    if (els.shuffle) {
      els.shuffle.addEventListener('click', function () {
        state.shuffle = !state.shuffle;
        this.classList.toggle('is-on', state.shuffle);
      });
    }
    if (els.repeat) {
      els.repeat.addEventListener('click', function () {
        state.repeat = state.repeat === 'all' ? 'one' : state.repeat === 'one' ? 'off' : 'all';
        this.classList.toggle('is-on', state.repeat !== 'off');
        this.setAttribute('title', 'Repeat: ' + state.repeat);
      });
    }
    if (els.seek) {
      els.seek.addEventListener('click', function (e) {
        var r = this.getBoundingClientRect();
        var pct = (e.clientX - r.left) / r.width;
        if (audio && isFinite(audio.duration)) audio.currentTime = pct * audio.duration;
        else if (state.duration) state.currentTime = pct * state.duration;
        updateTimes();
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
        next = [{ name: 'Coding Radio', slug: 'coding-radio', tracks: [] }];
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
      state.playlist = Math.min(state._savedPlaylist || 0, state.playlists.length - 1);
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
  };
})();
