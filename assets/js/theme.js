(function () {
  var storageKey = 'theme';
  var root = document.documentElement;
  var buttons = document.querySelectorAll('.theme-switcher button[data-theme-value]');
  var media = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function isValid(value) {
    return value === 'light' || value === 'dark' || value === 'system';
  }

  function readPreference() {
    try {
      var stored = localStorage.getItem(storageKey);
      if (isValid(stored)) {
        return stored;
      }
    } catch (e) {}
    return 'system';
  }

  function applyTheme(preference) {
    var dark = preference === 'dark' || (preference === 'system' && Boolean(media && media.matches));
    root.classList.toggle('dark', dark);
    root.setAttribute('data-theme-preference', preference);
    buttons.forEach(function (button) {
      button.setAttribute('aria-pressed', button.getAttribute('data-theme-value') === preference ? 'true' : 'false');
    });
  }

  buttons.forEach(function (button) {
    button.addEventListener('click', function () {
      var value = button.getAttribute('data-theme-value');
      if (!isValid(value)) {
        return;
      }
      try {
        localStorage.setItem(storageKey, value);
      } catch (e) {}
      applyTheme(value);
    });
  });

  if (media && media.addEventListener) {
    media.addEventListener('change', function () {
      if (readPreference() === 'system') {
        applyTheme('system');
      }
    });
  }

  applyTheme(readPreference());
})();
