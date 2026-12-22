// Runs synchronously from <head> (external file: the CSP blocks inline scripts)
// so the stored theme is applied before first paint.
(function () {
  try {
    var t = localStorage.getItem('tally-theme');
    if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t;
  } catch {
    // storage unavailable: follow system preference
  }
})();
