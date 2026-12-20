(function(){
  var A = window.__OM_ASSET_BASE_OVERRIDE || window.__OM_ASSETS;
  var BASE = location.origin + location.pathname.replace(/[^/]*$/, '');
  var MAN = window.__PRELOAD || { site: [], assets: [] };
  var VER = window.__PRELOAD_V || '1';
  var SC = (window.__PRELOAD_CACHES && window.__PRELOAD_CACHES.site) || 'omori-site-v1';
  var AC = (window.__PRELOAD_CACHES && window.__PRELOAD_CACHES.assets) || 'omori-assets-v1';
  var TOKEN = SC + '|' + AC + '|' + VER + '|' + (MAN.site || []).length + '|' + (MAN.assets || []).length;
  var API = 'https://omori-api.nag1batorpom.workers.dev';
  var t0 = Date.now();
  var T = window.__bootTimes = {};
  function mark(n){ T[n] = Date.now() - t0; }

  var bootEl = document.getElementById('__load'), fillEl = document.getElementById('__loadfill'), infoEl = document.getElementById('__loadinfo');
  var bgEl = document.getElementById('__bg'), bgFill = document.getElementById('__bgfill'), bgText = document.getElementById('__bgtext');
  var TEXT = window.__TEXT_FILES = {};
  var dec = window.TextDecoder ? new TextDecoder('utf-8') : null;
  var TEXT_RE = /\.(kel|pluto|aubrey|ya?ml|hero|json)$/i;
  var SCRIPTS_A = [
    'js/libs/pixi.js', 'js/libs/pixi-tilemap.js', 'js/libs/pixi-picture.js', 'js/libs/fpsmeter.js',
    'js/libs/lz-string.js', 'js/libs/iphone-inline-video.browser.js', 'js/rpg_core.js', 'js/web_shim.js',
    'js/rpg_managers.js', 'js/rpg_objects.js', 'js/rpg_scenes.js', 'js/rpg_sprites.js', 'js/rpg_windows.js',
    'js/plugin_patch.js', 'js/api_logger.js', 'js/plugins.js', 'js/zh_cjk.js', 'js/main.js'
  ];
  var SCRIPTS_B = ['js/cloudsave.js', 'js/touch_ui.js'];
  var BG_CONC = 6;

  function encPath(p){ return p.split('/').map(encodeURIComponent).join('/'); }
  function mb(n){ return (n / 1048576).toFixed(1); }
  function secs(s){ if (!isFinite(s) || s < 0) return '?'; if (s < 60) return Math.ceil(s) + ' с'; if (s < 3600) return Math.ceil(s / 60) + ' мин'; return Math.floor(s / 3600) + ' ч ' + Math.round((s % 3600) / 60) + ' мин'; }
  function diag(type, details){
    try { fetch(API + '/api/log', { method: 'POST', mode: 'cors', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: type, details: String(details || '').slice(0, 1900) }) }).catch(function(){}); } catch (x) {}
  }

  var tasks = [];
  (MAN.site || []).forEach(function(e){ var p = e[0]; tasks.push({ p: p, b: e[1], s: 1, k: p.toLowerCase(), tx: TEXT_RE.test(p), u: new URL(BASE + encPath(p)).href }); });
  (MAN.assets || []).forEach(function(e){ var p = e[0]; tasks.push({ p: p, b: e[1], s: 0, k: '', tx: false, u: new URL(A + encPath(p)).href }); });
  function isBoot(t){ return t.s && !/^(maps\/|data\/Map\d)/.test(t.p); }
  var bootTextTasks = tasks.filter(function(t){ return isBoot(t) && t.tx; });
  var bgTasks = tasks.filter(function(t){ return !isBoot(t); });
  var bgTotalB = bgTasks.reduce(function(s, t){ return s + t.b; }, 0);

  function Stats(list){
    this.total = list.length;
    this.totalB = list.reduce(function(s, t){ return s + t.b; }, 0);
    this.done = 0; this.doneB = 0; this.fail = 0;
    this.spd = 0; this.lastB = 0; this.lastT = Date.now();
  }
  Stats.prototype.tick = function(){
    var now = Date.now(), dt = (now - this.lastT) / 1000;
    if (dt > 0) { var inst = (this.doneB - this.lastB) / dt; this.spd = this.spd ? this.spd * 0.75 + inst * 0.25 : inst; this.lastB = this.doneB; this.lastT = now; }
  };
  Stats.prototype.line = function(label){
    this.tick();
    var pct = this.totalB ? Math.min(100, this.doneB / this.totalB * 100) : 100;
    var eta = this.spd > 1024 ? (this.totalB - this.doneB) / this.spd : NaN;
    return label + ': ' + this.done + ' / ' + this.total + ' файлов · ' + mb(this.doneB) + ' / ' + mb(this.totalB) + ' МБ (' + pct.toFixed(1) + '%) · ' + mb(this.spd) + ' МБ/с · осталось ~' + secs(eta) + (this.fail ? ' · ошибок: ' + this.fail : '');
  };

  function getBuf(t, st){
    return new Promise(function(resolve){
      var tries = 0;
      (function attempt(){
        fetch(t.u).then(function(r){
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.arrayBuffer();
        }).then(function(buf){
          resolve(buf);
        }).catch(function(){
          tries++;
          if (tries >= 4) { resolve(null); return; }
          setTimeout(attempt, 600 * tries);
        });
      })();
    });
  }

  function loadBootTexts(cache, st){
    var i = 0;
    function worker(){
      if (i >= bootTextTasks.length) return Promise.resolve();
      var t = bootTextTasks[i++];
      return cache.match(t.u, { ignoreVary: true }).then(function(r){ return r ? r.arrayBuffer() : null; }).catch(function(){ return null; }).then(function(buf){
        if (buf) { try { TEXT[t.k] = dec.decode(buf); } catch (e) {} st.done++; st.doneB += t.b; return null; }
        return getBuf(t, st).then(function(b){
          if (b) { try { TEXT[t.k] = dec.decode(b); } catch (e) {} st.done++; st.doneB += t.b; }
          else st.fail++;
        });
      }).then(worker);
    }
    var ws = [];
    for (var n = 0; n < 24; n++) ws.push(worker());
    return Promise.all(ws);
  }

  function loadBundle(st){
    var u = new URL(BASE + 'boot_texts.json').href;
    var B = MAN.bundle || { b: 1, n: bootTextTasks.length };
    return fetch(u).then(function(r){
      if (!r.ok) throw new Error('HTTP ' + r.status);
      st.total = B.n; st.totalB = B.b;
      if (r.body && r.body.getReader) {
        var reader = r.body.getReader(), parts = [], got = 0;
        return (function pump(){
          return reader.read().then(function(x){
            if (x.done) {
              var all = new Uint8Array(got), off = 0;
              parts.forEach(function(p){ all.set(p, off); off += p.length; });
              st.done = B.n; st.doneB = got;
              return JSON.parse(dec.decode(all));
            }
            parts.push(x.value); got += x.value.length;
            st.doneB = got; st.done = Math.min(B.n, Math.round(got / B.b * B.n));
            return pump();
          });
        })();
      }
      return r.json().then(function(o){ st.done = B.n; st.doneB = B.b; return o; });
    }).then(function(obj){ for (var k in obj) { TEXT[k] = obj[k]; } });
  }

  function ensureControl(){
    return new Promise(function(resolve){
      if (navigator.serviceWorker.controller) return resolve();
      var done = false;
      function fin(){ if (done) return; done = true; resolve(); }
      navigator.serviceWorker.addEventListener('controllerchange', fin);
      setTimeout(fin, 6000);
    });
  }

  var bgSt = new Stats(bgTasks);
  var titleReached = false;
  var bgDone = false;

  function bgLine(){ return bgSt.line('Кэширование всех ресурсов'); }
  function drawBg(){
    if (!bgEl) return;
    if (bgDone) {
      bgEl.style.display = 'block';
      bgFill.style.width = '100%';
      bgText.textContent = 'Все ресурсы OMORI сохранены в кэш браузера: ' + bgTasks.length + ' файлов · ' + mb(bgTotalB) + ' МБ. Повторный запуск мгновенный.';
      return;
    }
    bgEl.style.display = 'block';
    bgFill.style.width = (bgSt.totalB ? Math.min(100, bgSt.doneB / bgSt.totalB * 100) : 0).toFixed(1) + '%';
    bgText.textContent = bgLine();
  }

  function runBg(){
    var i = 0, active = 0;
    function pump(){
      while (active < BG_CONC && i < bgTasks.length) {
        var t = bgTasks[i++];
        active++;
        getBuf(t, bgSt).then(function(b){
          if (b) { bgSt.doneB += t.b; } else { bgSt.fail++; }
          bgSt.done++;
          active--; pump();
        });
      }
      if (active === 0 && i >= bgTasks.length) finishBg();
    }
    pump();
  }

  function finishBg(){
    mark('all_cached');
    bgDone = true;
    try { localStorage.setItem('OM_FULL_CACHE', TOKEN); } catch (e) {}
    diag('cached', bgTasks.length + ' files, ' + mb(bgTotalB) + 'MB in ' + Math.round((Date.now() - t0) / 1000) + 's, fail=' + bgSt.fail);
    var iv = setInterval(function(){
      drawBg();
      if (titleReached) { clearInterval(iv); setTimeout(function(){ bgEl.style.display = 'none'; }, 4500); }
    }, 500);
    drawBg();
    if (titleReached) setTimeout(function(){ bgEl.style.display = 'none'; }, 4500);
  }

  function startBg(){
    if (!bgTasks.length) return;
    var full = null;
    try { full = localStorage.getItem('OM_FULL_CACHE'); } catch (e) {}
    if (full === TOKEN) { mark('bg_skipped'); bgDone = true; return; }
    mark('bg_start');
    var iv = setInterval(function(){
      if (titleReached) drawBg();
    }, 400);
    runBg();
  }

  function watchTitle(){
    var wait = setInterval(function(){
      try {
        var sc = window.SceneManager && SceneManager._scene;
        if (!sc) return;
        var n = sc.constructor.name;
        if (n === 'Scene_SplashScreens' || n === 'Scene_OmoriTitleScreen' || n === 'Scene_Map') {
          clearInterval(wait);
          mark('title_shown');
          titleReached = true;
          if (bootEl.style.display !== 'none') {
            bootEl.classList.add('hide');
            setTimeout(function(){ bootEl.style.display = 'none'; }, 600);
          }
          if (bgDone) return;
          drawBg();
          diag('loaded', 'scene ' + n + ' in ' + Math.round((Date.now() - t0) / 1000) + 's');
        }
      } catch (x) {}
    }, 200);
  }

  function startGame(){
    if (window.__started) return Promise.resolve();
    window.__started = true;
    mark('scripts_start');
    return new Promise(function(resolve){
      function add(src){
        var s = document.createElement('script');
        s.type = 'text/javascript';
        s.src = src;
        s.async = false;
        document.body.appendChild(s);
        return s;
      }
      var mainEl = null;
      SCRIPTS_A.forEach(function(src){ var el = add(src); if (src === 'js/main.js') mainEl = el; });
      function onMain(){
        var bLast = null;
        SCRIPTS_B.forEach(function(src){ bLast = add(src); });
        function doneB(){
          mark('scripts_loaded');
          watchTitle();
          resolve();
        }
        if (bLast) { bLast.addEventListener('load', function(){ setTimeout(doneB, 0); }); bLast.addEventListener('error', function(){ setTimeout(doneB, 0); }); }
        else setTimeout(doneB, 0);
      }
      // main.js loads all plugin scripts (async=false) while executing; they are queued before SCRIPTS_B.
      if (mainEl) { mainEl.addEventListener('load', function(){ setTimeout(onMain, 0); }); mainEl.addEventListener('error', function(){ setTimeout(onMain, 0); }); }
      else setTimeout(onMain, 0);
    }).then(function(){
      try {
        var f = window.onload;
        window.onload = null;
        if (typeof f === 'function') f();
      } catch (e) { console.error(e); }
    });
  }

  function boot(){ startGame().then(startBg); }

  if (!('serviceWorker' in navigator) || !window.caches || !window.fetch) { boot(); return; }

  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  mark('sw_register');
  navigator.serviceWorker.register('sw.js', { scope: './' }).then(function(){ return navigator.serviceWorker.ready; }).then(ensureControl).then(function(){
    mark('sw_ready');
    return caches.open(SC);
  }).then(function(cache){
    var st = new Stats(bootTextTasks);
    var label = 'Подготовка данных (этап 1/2)';
    var iv = setInterval(function(){
      fillEl.style.width = (st.totalB ? Math.min(100, st.doneB / st.totalB * 100) : 0).toFixed(1) + '%';
      infoEl.textContent = st.line(label);
    }, 250);
    var p = MAN.bundle ? loadBundle(st).catch(function(){ return loadBootTexts(cache, st); }) : loadBootTexts(cache, st);
    return p.then(function(){
      clearInterval(iv);
      mark('texts_loaded');
      fillEl.style.width = '100%';
      infoEl.textContent = 'Запуск игры… / 正在启动游戏…';
    });
  }).then(function(){
    mark('game_launch');
    return startGame();
  }).then(function(){
    startBg();
  }).catch(function(err){
    console.warn('preload failed, booting directly', err);
    boot();
  });
})();
