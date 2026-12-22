'use strict';

// Storage is available in the extension's isolated world. Only the user's
// chosen numerical settings are passed to the page-world grade calculation.
(() => {
  const { SETTINGS_ATTRIBUTE, SETTINGS_KEY, normalizeSettings } = DnevnikAverage;
  const storage = (globalThis.browser ?? globalThis.chrome).storage;
  let receivedChange = false;

  function publish(value) {
    document.documentElement.setAttribute(SETTINGS_ATTRIBUTE, JSON.stringify(normalizeSettings(value)));
  }

  storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && Object.hasOwn(changes, SETTINGS_KEY)) {
      receivedChange = true;
      publish(changes[SETTINGS_KEY].newValue);
    }
  });
  storage.local.get(SETTINGS_KEY).then(result => {
    if (!receivedChange) publish(result[SETTINGS_KEY]);
  }).catch(() => {
    if (!receivedChange) publish(undefined);
  });
})();
