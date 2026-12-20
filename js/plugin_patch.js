if (window.PluginManager) {
  PluginManager.loadScript = function(name) {
    if (!/\.js$/i.test(name)) name += '.js';
    var url = this._path + name;
    var script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = url;
    script.async = false;
    script.onerror = this.onError.bind(this);
    script._url = url;
    document.body.appendChild(script);
  };
}
