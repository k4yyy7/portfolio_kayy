/* ============================================================
   THE BLACK ARCHIVE — album.js
   The album pane of the Coding Radio section: one personal album
   holding every track that exists, with the full transport — play,
   next, previous, repeat, shuffle, seek, volume and mute.

   It renders the single engine in music.js; it never owns an audio
   element of its own, so two tracks can never play at once.

   PRIVACY: only what the public playlist tables hold is shown here.
   ============================================================ */

(function () {
  'use strict';

  var R = window.ArchiveRadio;
  if (!R) return;

  var els = {};
  var seekDrag = false;

  function $(id) { return document.getElementById(id); }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtTime(s) {
    if (!s || isNaN(s)) return '0:00';
    var m = Math.floor(s / 60);
    var sec = Math.floor(s % 60);
    return m + ':' + String(sec).padStart(2, '0');
  }

  /* A stable colour pair per track, kept inside the midnight/ice range
     so the album looks like one record instead of a pile of colours. */
  function seedOf(s) {
    var h = 0;
    s = String(s || '');
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 100000;
    return h;
  }
  function palette(s) {
    var h = 188 + (seedOf(s) % 108);
    return {
      c1: 'hsl(' + h + ' 58% 26%)',
      c2: 'hsl(' + ((h + 24) % 360) + ' 52% 11%)',
    };
  }

  function coverFor(track) {
    if (track.artwork) {
      return '<span class="album__cover-sm album__cover-sm--img"><img src="' + esc(track.artwork) + '" alt=""></span>';
    }
    var p = palette(track.title + track.artist);
    var initial = String(track.artist || track.title || '?').trim().charAt(0).toUpperCase();
    return '<span class="album__cover-sm" style="--c1:' + p.c1 + ';--c2:' + p.c2 + '">' + esc(initial) + '</span>';
  }

  /* ---------------- COLLECTIONS ---------------- */
  function renderCollections() {
    if (!els.collections) return;
    var state = R.getState();
    var list = state.collections || [];
    els.collections.innerHTML = list.map(function (c) {
      var active = c.id === state.collection.id;
      return '<button class="' + (active ? 'is-active' : '') + '" data-id="' + esc(c.id) + '">' +
        esc(c.name) + ' <span style="opacity:.5">' + (c.tracks ? c.tracks.length : 0) + '</span></button>';
    }).join('');
    els.collections.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        R.selectCollection(b.getAttribute('data-id'));
      });
    });
  }

  /* ---------------- HEADER ---------------- */
  function renderHead() {
    if (!els.title) return;
    var state = R.getState();
    var c = state.collection;
    var tracks = (c && c.tracks) || [];
    var total = 0;
    tracks.forEach(function (t) {
      var d = t.duration || state.durations[t.src];
      if (d) total += d;
    });
    if (els.kind) els.kind.textContent = (c && c.kind) || 'Album';
    if (els.title) els.title.textContent = (c && c.name) || 'Album';
    if (els.sub) {
      var parts = [tracks.length + (tracks.length === 1 ? ' track' : ' tracks')];
      if (total) parts.push(fmtTime(total) + ' total');
      parts.push('recorded income from the coding years');
      els.sub.textContent = parts.join(' · ');
    }
    if (els.cover) {
      els.cover.setAttribute('data-collection', (c && c.name) || '');
    }
  }

  /* ---------------- TRACK LIST ---------------- */
  function renderList() {
    if (!els.list) return;
    var state = R.getState();
    var tracks = (state.collection && state.collection.tracks) || [];
    if (!tracks.length) {
      els.list.innerHTML = '<li class="album__empty">No tracks in this collection yet.</li>';
      return;
    }
    els.list.innerHTML = tracks.map(function (t, i) {
      var active = i === state.index && state.track;
      var broken = !!state.failedSkipped[i];
      var dur = t.duration || state.durations[t.src];
      var idx = active
        ? '<span class="album__eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
        : '<span class="album__idx">' + String(i + 1).padStart(2, '0') + '</span>';
      return '<li class="album__row' + (active ? ' is-active' : '') + (broken ? ' is-broken' : '') + '" data-i="' + i + '" tabindex="0">' +
        idx +
        coverFor(t) +
        '<span class="album__meta">' +
          '<span class="album__name">' + esc(t.title) + '</span>' +
          '<span class="album__artist">' + esc(t.artist || 'Unknown artist') + (t.album ? ' · ' + esc(t.album) : '') + '</span>' +
        '</span>' +
        '<span class="album__dur">' + (dur ? fmtTime(dur) : '—') + '</span>' +
      '</li>';
    }).join('');

    els.list.querySelectorAll('.album__row').forEach(function (row) {
      var i = parseInt(row.getAttribute('data-i'), 10);
      row.addEventListener('click', function () { R.playIndex(i); });
      row.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          R.playIndex(i);
        }
      });
    });
  }

  /* ---------------- NOW PLAYING ---------------- */
  var STATUS = {
    idle: 'Idle',
    loading: 'Loading…',
    playing: 'Playing',
    paused: 'Paused',
    ended: 'Finished',
    blocked: 'Needs a click',
    error: 'Unavailable',
  };

  function renderNow() {
    var state = R.getState();
    var t = state.track;
    if (els.nowTitle) els.nowTitle.textContent = t ? t.title : 'No track selected';
    if (els.nowArtist) els.nowArtist.textContent = t ? (t.artist || 'Unknown artist') : '—';
    if (els.nowArt) {
      els.nowArt.innerHTML = t ? coverFor(t) : '<span class="album__cover-sm" style="--c1:#16202e;--c2:#0d1117">♪</span>';
    }
    if (els.status) {
      els.status.textContent = STATUS[state.status] || 'Idle';
      els.status.setAttribute('data-status', state.status);
    }
    if (els.root) els.root.classList.toggle('is-playing', !!state.playing);
    if (els.playBtn) {
      els.playBtn.innerHTML = state.playing
        ? '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>';
      els.playBtn.setAttribute('aria-label', state.playing ? 'Pause' : 'Play');
    }
    if (els.shuffleBtn) {
      els.shuffleBtn.classList.toggle('is-on', !!state.shuffle);
      els.shuffleBtn.setAttribute('aria-pressed', state.shuffle ? 'true' : 'false');
    }
    if (els.repeatBtn) {
      els.repeatBtn.classList.toggle('is-on', state.repeat !== 'off');
      els.repeatBtn.setAttribute('aria-pressed', state.repeat !== 'off' ? 'true' : 'false');
      els.repeatBtn.setAttribute('title', 'Repeat: ' + state.repeat);
      if (els.repeatOne) els.repeatOne.hidden = state.repeat !== 'one';
    }
    if (els.muteBtn) {
      els.muteBtn.innerHTML = state.muted
        ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
      els.muteBtn.setAttribute('aria-label', state.muted ? 'Unmute' : 'Mute');
      els.muteBtn.classList.toggle('is-on', !!state.muted);
    }
    if (els.vol) els.vol.value = String(state.muted ? 0 : state.volume);
    if (els.playAlbum) {
      els.playAlbum.textContent = state.playing ? 'Pause' : 'Play';
    }
  }

  /* ---------------- PROGRESS ---------------- */
  function renderTime() {
    var state = R.getState();
    var pct = state.duration > 0 ? (state.currentTime / state.duration) * 100 : 0;
    if (els.fill) els.fill.style.width = pct + '%';
    if (els.cur) els.cur.textContent = fmtTime(state.currentTime);
    if (els.dur) els.dur.textContent = fmtTime(state.duration);
    if (els.seek) {
      els.seek.setAttribute('aria-valuenow', String(Math.round(pct)));
      els.seek.setAttribute('aria-valuetext', fmtTime(state.currentTime) + ' of ' + fmtTime(state.duration));
    }
  }

  /* ---------------- SEEK ---------------- */
  function ratioAt(e) {
    var r = els.seek.getBoundingClientRect();
    if (!r.width) return 0;
    return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
  }
  function bindSeek() {
    if (!els.seek) return;
    els.seek.addEventListener('pointerdown', function (e) {
      seekDrag = true;
      try { els.seek.setPointerCapture(e.pointerId); } catch (err) { /* not supported */ }
      R.seekTo(ratioAt(e));
    });
    els.seek.addEventListener('pointermove', function (e) {
      if (seekDrag) R.seekTo(ratioAt(e));
    });
    els.seek.addEventListener('pointerup', function (e) {
      seekDrag = false;
      try { els.seek.releasePointerCapture(e.pointerId); } catch (err) { /* not supported */ }
    });
    els.seek.addEventListener('pointercancel', function () { seekDrag = false; });
    els.seek.addEventListener('keydown', function (e) {
      var state = R.getState();
      if (!state.duration) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); R.seekTo((state.currentTime + 5) / state.duration); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); R.seekTo((state.currentTime - 5) / state.duration); }
      if (e.key === 'Home') { e.preventDefault(); R.seekTo(0); }
      if (e.key === 'End') { e.preventDefault(); R.seekTo(1); }
    });
  }

  /* ---------------- INIT ---------------- */
  function init() {
    els.root = $('album');
    if (!els.root) return;

    els.collections = $('radioPanePlaylists');
    els.cover = $('albumCover');
    els.kind = $('albumKind');
    els.title = $('albumTitle');
    els.sub = $('albumSub');
    els.list = $('albumTracks');
    els.playAlbum = $('albumPlay');
    els.shuffleAlbum = $('albumShuffle');
    els.nowArt = $('albumNowArt');
    els.nowTitle = $('albumNowTitle');
    els.nowArtist = $('albumNowArtist');
    els.status = $('albumStatus');
    els.shuffleBtn = $('albumShuffleBtn');
    els.prevBtn = $('albumPrevBtn');
    els.playBtn = $('albumPlayBtn');
    els.nextBtn = $('albumNextBtn');
    els.repeatBtn = $('albumRepeatBtn');
    els.repeatOne = $('albumRepeatOne');
    els.muteBtn = $('albumMuteBtn');
    els.vol = $('albumVol');
    els.seek = $('albumSeek');
    els.fill = $('albumFill');
    els.cur = $('albumCur');
    els.dur = $('albumDur');

    if (els.playAlbum) {
      els.playAlbum.addEventListener('click', function () {
        var state = R.getState();
        if (state.playing) { R.toggle(); return; }
        // Start the collection from the beginning when nothing is running.
        if (!state.track || state.status === 'ended') R.playIndex(0);
        else R.toggle();
      });
    }
    if (els.shuffleAlbum) {
      els.shuffleAlbum.addEventListener('click', function () {
        var state = R.getState();
        var on = !state.shuffle;
        R.setShuffle(on);
        if (on) {
          var tracks = (state.collection && state.collection.tracks) || [];
          if (tracks.length > 1) {
            var pick = Math.floor(Math.random() * tracks.length);
            R.playIndex(pick);
          }
        }
      });
    }
    if (els.shuffleBtn) els.shuffleBtn.addEventListener('click', function () { R.setShuffle(!R.getState().shuffle); });
    if (els.prevBtn) els.prevBtn.addEventListener('click', function () { R.prev(); });
    if (els.playBtn) els.playBtn.addEventListener('click', function () { R.toggle(); });
    if (els.nextBtn) els.nextBtn.addEventListener('click', function () { R.next(); });
    if (els.repeatBtn) {
      els.repeatBtn.addEventListener('click', function () {
        var mode = R.getState().repeat;
        R.setRepeat(mode === 'all' ? 'one' : mode === 'one' ? 'off' : 'all');
      });
    }
    if (els.muteBtn) els.muteBtn.addEventListener('click', function () { R.toggleMute(); });
    if (els.vol) {
      els.vol.addEventListener('input', function () { R.setVolume(parseFloat(this.value)); });
    }

    bindSeek();

    R.on(function (evt) {
      if (evt === 'time') { renderTime(); return; }
      if (evt === 'status') { renderNow(); renderTime(); return; }
      if (evt === 'mode') { renderNow(); return; }
      if (evt === 'track') { renderList(); renderNow(); renderTime(); return; }
      if (evt === 'collection') { renderCollections(); renderHead(); renderList(); renderNow(); return; }
      if (evt === 'list') { renderCollections(); renderHead(); renderList(); return; }
    });

    renderCollections();
    renderHead();
    renderList();
    renderNow();
    renderTime();
    if (window.lucide) window.lucide.createIcons();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
