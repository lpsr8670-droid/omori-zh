(function() {
    var API = 'https://omori-api.nag1batorpom.workers.dev';
    var clientId = '';
    try { clientId = localStorage.getItem('OM_CLIENT_ID') || ''; } catch (x) {}
    window.__omClientId = clientId;
    function setClientId(id) {
        clientId = id; window.__omClientId = id;
        try { localStorage.setItem('OM_CLIENT_ID', id); } catch (x) {}
        try { window.dispatchEvent(new CustomEvent('om-client-id', { detail: id })); } catch (x) {}
    }
    function ping() {
        fetch(API + '/api/ping?clientId=' + encodeURIComponent(clientId), { mode: 'cors' })
            .then(function(r) { return r.json(); })
            .then(function(d) { if (d && d.clientId && d.clientId !== clientId) setClientId(d.clientId); })
            .catch(function() {});
    }
    ping();
    setInterval(ping, 30000);
    document.addEventListener('visibilitychange', function() { if (!document.hidden) ping(); });
    window.addEventListener('pageshow', ping);
    window.addEventListener('focus', ping);
    var seen = {}, sent = 0;
    function report(msg) {
        msg = String(msg || '').slice(0, 1900);
        if (!msg || seen[msg] || sent >= 30) return;
        if (/play\(\) (failed because the user didn't interact|can only be initiated)|not allowed to start|The operation was aborted|FetchEvent\.respondWith|^Promise: Load failed$/i.test(msg)) return;
        seen[msg] = 1; sent++;
        fetch(API + '/api/log', { method: 'POST', mode: 'cors', keepalive: true, headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: 'error', details: msg, clientId: clientId }) }).catch(function() {});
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
    window.addEventListener('load', function() { wrapCatch(); setTimeout(wrapCatch, 3000); });
    function leave() {
        if (!clientId) return;
        try {
            var body = JSON.stringify({ clientId: clientId });
            if (navigator.sendBeacon) navigator.sendBeacon(API + '/api/disconnect', new Blob([body], { type: 'application/json' }));
            else fetch(API + '/api/disconnect', { method: 'POST', mode: 'cors', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: body }).catch(function() {});
        } catch (x) {}
    }
    window.addEventListener('pagehide', leave);
    window.addEventListener('beforeunload', leave);
})();
