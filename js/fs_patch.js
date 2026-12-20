/* Modern browsers dropped the legacy FullScreen API names used by RPG Maker MV. */
(function () {
    if (typeof Graphics === 'undefined') return;
    var proto = Graphics.prototype;
    var isFS = function () {
        return !!(document.fullscreenElement || document.webkitFullscreenElement ||
            document.mozFullScreenElement || document.msFullscreenElement);
    };
    var reqFS = function () {
        var el = document.documentElement;
        var fn = el.requestFullscreen || el.webkitRequestFullscreen ||
            el.mozRequestFullScreen || el.msRequestFullscreen;
        if (!fn) return;
        try { var p = fn.call(el); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    };
    var cancelFS = function () {
        var fn = document.exitFullscreen || document.webkitExitFullscreen ||
            document.mozCancelFullScreen || document.msExitFullscreen;
        if (!fn) return;
        try { var p = fn.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) {}
    };
    var toggleFS = function () {
        if (isFS()) cancelFS(); else reqFS();
    };
    proto._isFullScreen = isFS;
    proto._requestFullScreen = reqFS;
    proto._cancelFullScreen = cancelFS;
    proto._switchFullScreen = toggleFS;
    Graphics._isFullScreen = isFS;
    Graphics._requestFullScreen = reqFS;
    Graphics._cancelFullScreen = cancelFS;
    Graphics._switchFullScreen = toggleFS;
    // A canceled keydown no longer grants the user activation fullscreen needs,
    // so toggle after the event is dispatched instead of preventing its default.
    var origKeyDown = Graphics._onKeyDown;
    Graphics._onKeyDown = function (event) {
        if (!event.ctrlKey && !event.altKey && event.keyCode === 115) {
            setTimeout(toggleFS, 0);
            return;
        }
        if (origKeyDown) return origKeyDown.apply(this, arguments);
    };
})();
