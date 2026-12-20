(function(){
  var base = location.origin + location.pathname.replace(/[^/]*$/, '');
  window.process = { platform:'win32', env:{}, argv:[], versions:{}, version:'v12.0.0', mainModule:{ filename: base + 'index.html' } };
  window.nw = { App: { argv: [] }, Window: { get: function(){ return { on: function(){}, show: function(){}, moveTo: function(){}, resizeTo: function(){}, focus: function(){} }; } }, Shell: {} };
  var FILES = window.__FS_FILES, DIRS = window.__FS_DIRS;
  function norm(p){
    p = String(p).replace(/\\/g, '/');
    var prefix = '';
    var m = p.match(/^https?:\/\/[^\/]+/);
    if (m) { prefix = m[0]; p = p.slice(prefix.length); }
    p = p.replace(/\/+/g, '/');
    var lead = p.charAt(0) === '/';
    var out = [];
    p.split('/').forEach(function(x){
      if (!x || x === '.') return;
      if (x === '..') { out.pop(); return; }
      out.push(x);
    });
    return prefix + (lead ? '/' : '') + out.join('/');
  }
  var BASE = norm(location.origin + location.pathname.replace(/[^\/]*$/, ''));
  function rel(p){
    p = norm(p);
    if (p.indexOf(BASE) === 0) p = p.slice(BASE.length);
    return p.replace(/^\/+/, '');
  }
  function actual(p){
    var r = rel(p), low = r.toLowerCase();
    if (FILES[low]) return FILES[low];
    var base = low.replace(/\.[^.\/]+$/, '');
    var exts = /\.(ya?ml)$/.test(low) ? (base.indexOf('languages/') === 0 ? ['.hero', '.pluto'] : ['.pluto']) :
               /\.json$/.test(low) ? (base.indexOf('maps/') === 0 ? ['.aubrey'] : base.indexOf('js/plugins/') === 0 ? ['.omori', '.js'] : ['.kel', '.pluto']) :
               /\.pluto$/.test(low) ? ['.yaml', '.yml'] : [];
    for (var i = 0; i < exts.length; i++) if (FILES[base + exts[i]]) return FILES[base + exts[i]];
    return r;
  }
  window.__resolveURL = function(p){ return BASE + '/' + actual(p); };
  function xhr(url){
    var x = new XMLHttpRequest();
    x.open('GET', url, false);
    x.overrideMimeType('text/plain; charset=utf-8');
    x.send(null);
    if ((x.status >= 200 && x.status < 300) || x.status === 0) return x.responseText;
    throw new Error('ENOENT ' + url);
  }
  function read(p){
    var rp = actual(p), k = rp.toLowerCase();
    if (/cutscene\.json$/.test(k)) return '{}';
    var T = window.__TEXT_FILES;
    if (T && T[k] !== undefined) return T[k];
    var t = xhr(BASE + '/' + rp);
    if (window.__TEXT_FILES) window.__TEXT_FILES[k] = t;
    return t;
  }
  var path = {
    sep: '/', delimiter: ':',
    dirname: function(p){ p = String(p).replace(/\\/g, '/').replace(/\/+$/, ''); var i = p.lastIndexOf('/'); return i < 0 ? '.' : (i === 0 ? '/' : p.slice(0, i)); },
    basename: function(p, e){ p = String(p).replace(/\\/g, '/'); var b = p.slice(p.lastIndexOf('/') + 1); if (e && b.slice(-e.length) === e) b = b.slice(0, -e.length); return b; },
    extname: function(p){ var b = this.basename(p); var i = b.lastIndexOf('.'); return i <= 0 ? '' : b.slice(i); },
    normalize: norm,
    join: function(){ return norm(Array.prototype.slice.call(arguments).filter(function(x){ return x !== '' && x !== undefined && x !== null; }).join('/')); },
    resolve: function(){ return norm(Array.prototype.slice.call(arguments).join('/')); },
    isAbsolute: function(p){ return /^([a-zA-Z]:[\\/]|[\\/])/.test(p) || /^https?:/.test(p); },
    relative: function(a, b){ return b; }
  };
  var fs = {
    readFileSync: function(p, o){ return read(p); },
    readFile: function(p, o, cb){ if (typeof o === 'function') { cb = o; } (window.__rflog = window.__rflog || []).push(String(p)); try { var t = read(p); setTimeout(function(){ cb(null, t); }, 0); } catch (e) { (window.__rflog = window.__rflog || []).push('ERR ' + e); setTimeout(function(){ cb(e); }, 0); } },
    readdirSync: function(p){ var k = rel(p).replace(/\/+/g, '/').replace(/\/$/, '').toLowerCase(); if (DIRS[k] === undefined) { throw new Error('ENOENT dir ' + p); } return DIRS[k].slice(); },
    existsSync: function(p){ var k = rel(p).replace(/\/$/, '').toLowerCase(); return !!(FILES[k] || DIRS[k] !== undefined); },
    statSync: function(p){ var k = rel(p).replace(/\/$/, '').toLowerCase(); if (DIRS[k] !== undefined) return { isFile: function(){return false;}, isDirectory: function(){return true;}, size: 0 }; return { isFile: function(){return true;}, isDirectory: function(){return false;}, size: 0 }; },
    lstatSync: function(p){ return this.statSync(p); },
    mkdirSync: function(){},
    writeFileSync: function(p, d){ try { localStorage.setItem('__fs:' + rel(p), String(d)); } catch (e) {} },
    writeFile: function(p, d, o, cb){ if (typeof o === 'function') { cb = o; } try { localStorage.setItem('__fs:' + rel(p), String(d)); } catch (e) {} if (cb) setTimeout(function(){ cb(null); }, 0); },
    unlinkSync: function(){}, renameSync: function(){}, copyFileSync: function(){},
    createReadStream: function(){ throw new Error('no stream'); },
    watch: function(){}, promises: {}
  };
  var mods = {};
  function loadMod(file){
    if (mods[file]) return mods[file].exports;
    var m = { exports: {} }; mods[file] = m;
    var code = read(file);
    var fn = new Function('require', 'module', 'exports', '__filename', '__dirname', code + '\n//# sourceURL=' + file);
    fn(function(n){ return req(n, file); }, m, m.exports, file, path.dirname(file));
    return m.exports;
  }
  function req(name, from){
    if (name === 'path') return path;
    if (name === 'fs') return fs;
    if (name === 'crypto') return { createDecipheriv: function(){ return { update: function(x){ return x; }, final: function(){ return ''; } }; }, createCipheriv: function(){ return { update: function(x){ return x; }, final: function(){ return ''; } }; } };
    var winStub = { on: function(){}, show: function(){}, moveTo: function(){}, resizeTo: function(){}, focus: function(){}, close: function(){}, isFullscreen: function(){return false;}, enterFullscreen: function(){}, leaveFullscreen: function(){}, minimize: function(){}, restore: function(){}, setAlwaysOnTop: function(){}, setShowInTaskbar: function(){} };
    if (name === 'nw.gui') return { Window: { get: function(){ return winStub; } }, Screen: { Init: function(){}, on: function(){}, screens: [] }, App: { argv: [] }, Shell: {}, Menu: function(){} };
    if (name === 'os') return { platform: function(){ return 'windows'; } };
    if (name === 'child_process') return { exec: function(){} };
    if (name === 'pixi.js') return window.PIXI;
    if (name.indexOf('js-yaml-master') >= 0) return loadMod('js/libs/js-yaml-master/index.js');
    if (name === './js/libs/greenworks') return new Proxy({ initAPI: function(){ return false; }, getAchievement: function(n, cb){ if (typeof cb === 'function') cb(false); }, getNumberOfAchievements: function(){ return 0; }, getAchievementNames: function(){ return []; } }, { get: function(t, k){ if (k in t) return t[k]; return function(){}; } });
    if (/^\.\.?\//.test(name)) {
      var p = norm(path.dirname(from || '') + '/' + name);
      var f = p.toLowerCase();
      if (FILES[f]) return loadMod(FILES[f]);
      if (FILES[f + '.js']) return loadMod(FILES[f + '.js']);
      return {};
    }
    return {};
  }
  window.require = function(n){ return req(n, 'index.html'); };
  window.Encryption = { decrypt: function(x){ return x; }, encrypt: function(x){ return x; } };
  if (window.Utils) window.Utils.isNwjs = function(){ return false; };
})();
