/* ============================================================
   THE BLACK ARCHIVE — admin-auth.js
   Login / sign-up for the private Control Room.
   ============================================================ */

(function () {
  'use strict';

  var CFG = window.ARCHIVE_CONFIG;
  var sb = null;

  function $(id) { return document.getElementById(id); }

  function setStatus(msg, kind) {
    var el = $('loginStatus');
    if (!el) return;
    el.className = 'form-status' + (kind ? ' is-' + kind : '');
    el.textContent = msg;
  }

  function client() {
    if (sb) return sb;
    if (!CFG.supabaseUrl || !CFG.supabaseAnonKey) {
      setStatus('Supabase is not configured. Add your project URL and anon key in assets/js/config.js.', 'err');
      return null;
    }
    if (!window.supabase) {
      setStatus('Supabase client failed to load. Check your connection.', 'err');
      return null;
    }
    sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
    return sb;
  }

  function isAdmin(userId) {
    var c = client();
    if (!c) return Promise.resolve(false);
    return c
      .from('profiles')
      .select('is_admin')
      .eq('id', userId)
      .maybeSingle()
      .then(function (res) {
        return !!(res.data && res.data.is_admin);
      })
      .catch(function () { return false; });
  }

  function enter() {
    var c = client();
    if (!c) return;
    c.auth.getUser().then(function (r) {
      var user = r.data && r.data.user;
      if (!user) return;
      return isAdmin(user.id).then(function (ok) {
        if (ok) {
          window.location.replace('index.html');
        } else {
          setStatus('This account does not have admin rights. Run 002_admin_setup.sql to grant them.', 'err');
          var btn = $('loginBtn');
          if (btn) { btn.disabled = false; btn.textContent = 'Enter Control Room'; }
        }
      });
    });
  }

  function init() {
    var form = $('loginForm');
    if (!form) return;

    // Already signed in? Go straight through.
    var c = client();
    if (c) {
      c.auth.getSession().then(function (r) {
        if (r.data && r.data.session) enter();
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var cc = client();
      if (!cc) return;

      var btn = $('loginBtn');
      btn.disabled = true;
      btn.textContent = 'Authenticating…';
      setStatus('Checking credentials…');

      var email = $('email').value.trim();
      var password = $('password').value;

      cc.auth.signInWithPassword({ email: email, password: password })
        .then(function (res) {
          if (res.error) throw res.error;
          return isAdmin(res.data.user.id);
        })
        .then(function (ok) {
          if (!ok) {
            throw new Error('This account does not have admin rights. Run 002_admin_setup.sql to grant them.');
          }
          setStatus('Welcome back.', 'ok');
          window.location.replace('index.html');
        })
        .catch(function (err) {
          setStatus(err.message || 'Sign in failed.', 'err');
          btn.disabled = false;
          btn.textContent = 'Enter Control Room';
        });
    });

    var signup = $('signupBtn');
    if (signup) {
      signup.addEventListener('click', function () {
        var cc = client();
        if (!cc) return;
        var email = $('email').value.trim();
        var password = $('password').value;
        if (!email || !password) {
          setStatus('Enter an email and password first, then press Create account.', 'err');
          return;
        }
        signup.disabled = true;
        setStatus('Creating account…');
        cc.auth.signUp({ email: email, password: password })
          .then(function (res) {
            if (res.error) throw res.error;
            if (res.data.session) {
              setStatus('Account created. Signing in…', 'ok');
              return isAdmin(res.data.user.id).then(function (ok) {
                if (ok) window.location.replace('index.html');
                else {
                  setStatus('Account created. It still needs admin rights — run 002_admin_setup.sql, then sign in.', 'ok');
                  signup.disabled = false;
                }
              });
            }
            setStatus('Account created. Check your email to confirm it, then sign in.', 'ok');
            signup.disabled = false;
          })
          .catch(function (err) {
            setStatus(err.message || 'Could not create the account.', 'err');
            signup.disabled = false;
          });
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
