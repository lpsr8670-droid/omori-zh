// Cloud backup of RPG Maker saves. The game keeps saves in localStorage only, so they
// vanish when browser data is cleared and are invisible on another origin (/game/ mirror).
// This script syncs the RPG Maker keys to the Worker (D1) per player and restores them.
(function () {
    var API = 'https://omori-api.nag1batorpom.workers.dev';
    if (location.hostname.indexOf('workers.dev') !== -1) API = location.origin;

    var KEY_RE = /^RPG (File\d+|Global|Config)$/;
    var META_KEY = 'OM_SAVE_META';
    var DEL_KEY = 'OM_SAVE_DEL';
    var CID_KEY = 'OM_CLIENT_ID';

    function readJson(k, def) {
        try { var v = JSON.parse(localStorage.getItem(k)); return v && typeof v === 'object' ? v : def; } catch (e) { return def; }
    }
    function writeJson(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
    function cid() { return window.__omClientId || localStorage.getItem(CID_KEY) || ''; }

    var meta = readJson(META_KEY, {});
    var del = readJson(DEL_KEY, []);
    var snapshot = {};

    function collect() {
        var out = {};
        try {
            for (var i = 0; i < localStorage.length; i++) {
                var k = localStorage.key(i);
                var m = k && k.match(KEY_RE);
                if (m) out[m[1]] = localStorage.getItem(k);
            }
        } catch (e) {}
        return out;
    }

    function push(saves, deleted) {
        var id = cid();
        if (!id) return;
        var body = JSON.stringify({ clientId: id, saves: saves || {}, deleted: deleted || [] });
        try {
            fetch(API + '/api/saves', {
                method: 'POST', mode: 'cors', keepalive: true,
                headers: { 'Content-Type': 'application/json' }, body: body
            }).catch(function () {});
        } catch (e) {}
    }

    // Upload local changes; mark local change time so a stale cloud copy never overrides them.
    function detectAndPush() {
        if (!cid()) return;
        var cur = collect();
        var changed = {}, deleted = [];
        var keys = {};
        for (var k in snapshot) keys[k] = 1;
        for (var k2 in cur) keys[k2] = 1;
        for (var slot in keys) {
            if (snapshot[slot] !== cur[slot]) {
                if (cur[slot] !== undefined) {
                    changed[slot] = cur[slot];
                    meta[slot] = Date.now();
                } else {
                    deleted.push(slot);
                    delete meta[slot];
                    if (del.indexOf(slot) === -1) del.push(slot);
                }
            }
        }
        snapshot = cur;
        if (Object.keys(changed).length || deleted.length) {
            writeJson(META_KEY, meta);
            writeJson(DEL_KEY, del);
            push(changed, deleted);
        }
    }

    // First sync for this browser: merge cloud and local.
    function merge() {
        var id = cid();
        if (!id) return;
        snapshot = collect();
        fetch(API + '/api/saves?clientId=' + encodeURIComponent(id), { mode: 'cors' })
            .then(function (r) { return r.json(); })
            .then(function (d) {
                if (!d || !d.saves) return;
                var local = collect();
                var toPush = {}, toDel = [];
                var imported = 0;
                var slots = {};
                for (var s in d.saves) slots[s] = 1;
                for (var l in local) slots[l] = 1;
                for (var slot in slots) {
                    var c = d.saves[slot];
                    var lv = local[slot];
                    if (c && lv === undefined) {
                        if (del.indexOf(slot) !== -1) { toDel.push(slot); continue; }
                        try { localStorage.setItem('RPG ' + slot, c.data); } catch (e) {}
                        meta[slot] = c.updatedAt;
                        imported++;
                    } else if (c && lv !== undefined) {
                        if (c.data !== lv && c.updatedAt > (meta[slot] || 0)) {
                            try { localStorage.setItem('RPG ' + slot, c.data); } catch (e) {}
                            meta[slot] = c.updatedAt;
                            imported++;
                        } else if (lv !== c.data) {
                            toPush[slot] = lv;
                            meta[slot] = Date.now();
                        }
                    } else if (lv !== undefined) {
                        toPush[slot] = lv;
                        meta[slot] = Date.now();
                    }
                }
                del = [];
                writeJson(META_KEY, meta);
                writeJson(DEL_KEY, del);
                if (Object.keys(toPush).length || toDel.length) push(toPush, toDel);
                snapshot = collect();
                if (imported) {
                    try { window.dispatchEvent(new CustomEvent('al-saves-restored', { detail: imported })); } catch (e) {}
                    console.log('[cloudsave] restored from cloud:', imported);
                }
            })
            .catch(function () {});
    }

    var started = false;
    function start() {
        if (started || !cid()) return;
        started = true;
        merge();
        setInterval(detectAndPush, 1500);
    }
    window.addEventListener('om-client-id', start);
    var t = setInterval(function () { if (cid()) { clearInterval(t); start(); } }, 300);

    window.addEventListener('pagehide', function () {
        if (!started) return;
        detectAndPush();
        var id = cid();
        if (id && navigator.sendBeacon) {
            try {
                navigator.sendBeacon(API + '/api/saves', new Blob([JSON.stringify({ clientId: id, saves: collect(), deleted: del })], { type: 'application/json' }));
            } catch (e) {}
        }
    });
})();
