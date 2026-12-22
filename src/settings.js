'use strict';

(() => {
  const { DEFAULT_SETTINGS, SETTINGS_KEY, normalizeSettings, validThresholds } = DnevnikAverage;
  const storage = (globalThis.browser ?? globalThis.chrome).storage.local;
  const form = document.getElementById('settings-form');
  const status = document.getElementById('status');
  const weightKeys = Object.keys(DEFAULT_SETTINGS.weights);
  const thresholdKeys = Object.keys(DEFAULT_SETTINGS.thresholds);

  function message(text, error = false) {
    status.textContent = text;
    status.dataset.error = String(error);
  }

  function updateRed() {
    const orange = document.getElementById('orange').valueAsNumber;
    document.getElementById('red-value').textContent = Number.isFinite(orange) ? orange.toFixed(2).replace('.', ',') : '—';
  }

  function fill(settings) {
    for (const key of weightKeys) document.getElementById(key).value = settings.weights[key];
    for (const key of thresholdKeys) document.getElementById(key).value = settings.thresholds[key];
    updateRed();
  }

  function readForm() {
    return {
      weights: Object.fromEntries(weightKeys.map(key => [key, document.getElementById(key).valueAsNumber])),
      thresholds: Object.fromEntries(thresholdKeys.map(key => [key, document.getElementById(key).valueAsNumber]))
    };
  }

  async function save(settings) {
    await storage.set({ [SETTINGS_KEY]: settings });
    message('Настройки сохранены.');
  }

  fill(DEFAULT_SETTINGS);
  storage.get(SETTINGS_KEY).then(result => fill(normalizeSettings(result[SETTINGS_KEY])))
    .catch(() => message('Не удалось загрузить настройки.', true));

  form.addEventListener('input', () => { updateRed(); message(''); });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const settings = readForm();
    if (!Object.values(settings.weights).every(value => Number.isFinite(value) && value > 0)) {
      message('Каждый вес должен быть больше нуля.', true);
      return;
    }
    if (!validThresholds(settings.thresholds)) {
      message('Пороги должны убывать от зелёного к оранжевому.', true);
      return;
    }
    void save(settings).catch(() => message('Не удалось сохранить настройки.', true));
  });
  document.getElementById('reset').addEventListener('click', () => {
    fill(DEFAULT_SETTINGS);
    void save(normalizeSettings(null)).catch(() => message('Не удалось сбросить настройки.', true));
  });
})();
