var SITE_CACHE = 'omori-site-fde82c7978';
var ASSETS_CACHE = 'omori-assets-v1';
var SITE_CACHE_P = caches.open(SITE_CACHE);
var ASSETS_CACHE_P = caches.open(ASSETS_CACHE);
var SELF_BASE = new URL('./', self.location.href).pathname;
var ASSETS_BASE = '/omori-zh-assets/';

self.addEventListener('install', function(e){
  self.skipWaiting();
});

self.addEventListener('activate', function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== SITE_CACHE && k !== ASSETS_CACHE; }).map(function(k){ return caches.delete(k); }));
  }).then(function(){ return self.clients.claim(); }));
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') return;
  var u = req.url;
  var origin = self.location.origin;
  var pathname = u.indexOf(origin + '/') === 0 ? u.slice(origin.length).split('?')[0] : null;
  if (!pathname) return;
  var isSite = pathname.indexOf(SELF_BASE) === 0 && pathname.indexOf(ASSETS_BASE) !== 0;
  var isAsset = pathname.indexOf(ASSETS_BASE) === 0;
  if (!isSite && !isAsset) return;
  if (isSite && /\/sw\.js$/.test(pathname)) return;
  var cacheP = isSite ? SITE_CACHE_P : ASSETS_CACHE_P;
  e.respondWith(cacheP.then(function(cache){
    return cache.match(req, { ignoreVary: true }).then(function(hit){
      if (hit) return hit;
      return fetch(req).then(function(res){
        if (res && res.ok && res.status === 200) {
          var copy = res.clone();
          cache.put(req, copy).catch(function(){});
        }
        return res;
      });
    });
  }));
});
