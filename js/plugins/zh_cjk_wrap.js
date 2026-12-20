/* Chinese text has no spaces, so YEP's space-based word wrap never breaks it. */
(function() {
    if (typeof Window_Base === "undefined") return;
    var _prev = Window_Base.prototype.processNormalCharacter;
    Window_Base.prototype.processNormalCharacter = function(textState) {
        if (textState && textState.text && typeof this.wordwrapWidth === "function") {
            var c = textState.text[textState.index];
            if (c && c !== "\n" && c.charCodeAt(0) >= 0x2E80 && textState.x > textState.left) {
                var w = this.textWidth(c);
                if (textState.x + w > this.wordwrapWidth()) {
                    textState.x = textState.left;
                    textState.y += textState.height;
                    textState.height = this.calcTextHeight(textState, false);
                }
            }
        }
        return _prev.call(this, textState);
    };
})();
