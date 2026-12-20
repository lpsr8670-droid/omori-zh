if (typeof $plugins !== 'undefined') $plugins.push({name:'zh_cjk_wrap', status:true, description:'CJK wrap', parameters:{}});
if (document.fonts && document.fonts.load) { try { document.fonts.load('24px GameFontCJK', '中'); } catch (e) {} }
