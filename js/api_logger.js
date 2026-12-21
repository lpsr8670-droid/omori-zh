(function() {
    var SINKS = [
        { api: 'https://omori-api.nag1batorpom.workers.dev', game: '', cidKey: 'OM_CLIENT_ID' },
        { api: 'https://andyleyley-api.nag1batorpom.workers.dev', game: 'omori', cidKey: 'OM_SHARED_CLIENT_ID' }
    ];
    function store(k, v) { try { localStorage.setItem(k, v); } catch (x) {} }

    SINKS.forEach(function(s) {
        try { s.clientId = localStorage.getItem(s.cidKey) || ''; } catch (x) { s.clientId = ''; }
        s.setClientId = function(id) {
            s.clientId = id;
            store(s.cidKey, id);
            if (s === SINKS[0]) {
                window.__omClientId = id;
                try { window.dispatchEvent(new CustomEvent('om-client-id', { detail: id })); } catch (x) {}
            }
        };
        s.ping = function() {
            fetch(s.api + '/api/ping?game=' + (s.game || 'omori') + '&clientId=' + encodeURIComponent(s.clientId), { mode: 'cors' })
                .then(function(r) { return r.json(); })
                .then(function(d) { if (d && d.clientId && d.clientId !== s.clientId) s.setClientId(d.clientId); })
                .catch(function() {});
        };
        s.send = function(type, details) {
            var body = { type: type, details: details, clientId: s.clientId };
            if (s.game) body.game = s.game;
            fetch(s.api + '/api/log', { method: 'POST', mode: 'cors', keepalive: true, headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body) })
                .then(function(r) { return r.json(); })
                .then(function(d) { if (d && d.clientId && d.clientId !== s.clientId) s.setClientId(d.clientId); })
                .catch(function() {});
        };
        s.leave = function() {
            if (!s.clientId) return;
            try {
                var body = { clientId: s.clientId };
                if (s.game) body.game = s.game;
                var blob = new Blob([JSON.stringify(body)], { type: 'application/json' });
                if (navigator.sendBeacon) navigator.sendBeacon(s.api + '/api/disconnect', blob);
                else fetch(s.api + '/api/disconnect', { method: 'POST', mode: 'cors', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).catch(function() {});
            } catch (x) {}
        };
        s.ping();
    });
    window.__omClientId = SINKS[0].clientId;

    setInterval(function() { SINKS.forEach(function(s) { s.ping(); }); }, 30000);
    document.addEventListener('visibilitychange', function() { if (!document.hidden) SINKS.forEach(function(s) { s.ping(); }); });
    window.addEventListener('pageshow', function() { SINKS.forEach(function(s) { s.ping(); }); });
    window.addEventListener('focus', function() { SINKS.forEach(function(s) { s.ping(); }); });

    var seen = {}, sent = 0;
    function report(msg) {
        msg = String(msg || '').slice(0, 1900);
        if (!msg || seen[msg] || sent >= 40) return;
        if (/play\(\) (failed because the user didn't interact|can only be initiated)|not allowed to start|The operation was aborted|FetchEvent\.respondWith|^Promise: Load failed$/i.test(msg)) return;
        seen[msg] = 1; sent++;
        SINKS.forEach(function(s) { s.send('error', msg); });
    }
    window.addEventListener('error', function(e) {
        if (e.target && e.target !== window && e.target.tagName) {
            report('Resource: <' + e.target.tagName.toLowerCase() + '> ' + (e.target.src || e.target.href || ''));
            return;
        }
        var err = e.error && e.error.stack ? e.error.stack : (e.message || 'Error');
        report('JS: ' + err + ' @ ' + (e.filename || '?') + ':' + (e.lineno || 0) + ':' + (e.colno || 0));
    }, true);
    window.addEventListener('unhandledrejection', function(e) {
        var r = e.reason;
        report('Promise: ' + (r && r.stack ? r.stack : (r && r.message ? r.message : String(r))));
    });
    var ce = console.error;
    console.error = function() {
        try {
            report('console.error: ' + Array.prototype.map.call(arguments, function(a) {
                return a && a.stack ? a.stack : (typeof a === 'object' ? JSON.stringify(a) : String(a));
            }).join(' '));
        } catch (x) {}
        return ce.apply(console, arguments);
    };
    function reportGameError(e) {
        try {
            var msg = e && e.stack ? (e.name ? e.name + ': ' + e.stack : e.stack) : (e && e.message ? e.message : String(e));
            report('Game: ' + msg);
        } catch (x) {}
    }
    function wrapCatch() {
        try {
            if (window.SceneManager && SceneManager.catchException && !SceneManager.catchException.__reported) {
                var orig = SceneManager.catchException;
                var wrapped = function(e) { reportGameError(e); return orig.apply(this, arguments); };
                wrapped.__reported = true;
                SceneManager.catchException = wrapped;
            }
        } catch (x) {}
    }
    wrapCatch();
    window.addEventListener('load', function() {
        wrapCatch();
        setTimeout(wrapCatch, 3000);
        SINKS.forEach(function(s) { s.send('loaded', 'loaded online=' + navigator.onLine + ' lang=' + (navigator.language || '?') + ' screen=' + screen.width + 'x' + screen.height); });
    });
    window.addEventListener('pagehide', function() { SINKS.forEach(function(s) { s.leave(); }); });
    window.addEventListener('beforeunload', function() { SINKS.forEach(function(s) { s.leave(); }); });
})();
