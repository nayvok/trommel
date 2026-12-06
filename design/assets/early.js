/* Applies the stored shell and scheme before the first paint, so a screen
 * never flashes the wrong theme. The mock writes these two keys on every
 * change; they are independent of the scenario state on purpose. */
(function () {
  var shell = 'yaru';
  var scheme = 'dark';
  try {
    var storedShell = localStorage.getItem('trommel.shell');
    if (storedShell === 'adwaita' || storedShell === 'yaru') shell = storedShell;
    var storedScheme = localStorage.getItem('trommel.scheme') || 'system';
    if (storedScheme === 'system') {
      storedScheme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    if (storedScheme === 'light' || storedScheme === 'dark') scheme = storedScheme;
  } catch (e) { /* private mode */ }
  var root = document.documentElement;
  root.dataset.shell = shell;
  root.dataset.scheme = scheme;
})();
