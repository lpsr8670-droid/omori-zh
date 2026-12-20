(function () {
    var root = document.getElementById('touch');
    if (!root) return;

    function send(code, down) {
        var ev = new KeyboardEvent(down ? 'keydown' : 'keyup', { bubbles: true, cancelable: true });
        Object.defineProperty(ev, 'keyCode', { get: function () { return code; } });
        Object.defineProperty(ev, 'which', { get: function () { return code; } });
        document.dispatchEvent(ev);
    }

    var btns = root.querySelectorAll('button[data-key]');
    for (var i = 0; i < btns.length; i++) {
        (function (b) {
            var code = parseInt(b.getAttribute('data-key'), 10);
            var down = false;
            function on(e) {
                if (code !== 115) e.preventDefault();
                e.stopPropagation();
                if (down) return;
                down = true; b.classList.add('down'); send(code, true);
            }
            function off(e) {
                if (e) { e.preventDefault(); e.stopPropagation(); }
                if (!down) return;
                down = false; b.classList.remove('down'); send(code, false);
            }
            b.addEventListener('pointerdown', on);
            b.addEventListener('pointerup', off);
            b.addEventListener('pointercancel', off);
            b.addEventListener('pointerleave', function (e) { if (down && e.pointerType === 'mouse') off(e); });
            b.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        })(btns[i]);
    }

    if (window.TouchInput) {
        TouchInput._onTouchStart = function () {};
        TouchInput._onTouchMove = function () {};
        TouchInput._onTouchEnd = function () {};
    }

    var okBtn = document.getElementById('tOk');
    var glow = false;
    function tick() {
        var le = document.getElementById('__load');
        if (le && le.classList.contains('hide') && root.style.display !== 'block') root.style.display = 'block';
        var active = false;
        try {
            var sc = SceneManager._scene;
            if (sc instanceof Scene_Map && typeof $gamePlayer !== 'undefined' && $gameMap) {
                var d = $gamePlayer.direction(), x = $gamePlayer.x, y = $gamePlayer.y;
                if (d === 6) x++; else if (d === 4) x--; else if (d === 8) y--; else if (d === 2) y++;
                var evs = $gameMap.eventsXy(x, y);
                for (var j = 0; j < evs.length; j++) {
                    var ev = evs[j];
                    var pg = ev.page && ev.page();
                    if (pg && pg.trigger === 0) { active = true; break; }
                }
            }
        } catch (e) {}
        if (active !== glow) { glow = active; okBtn.classList.toggle('glow', glow); }
        requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
})();
