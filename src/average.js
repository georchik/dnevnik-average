'use strict';

const DnevnikAverage = (() => {
  const DEFAULT_SETTINGS = Object.freeze({
    weights: Object.freeze({ control: 5, check: 3, test: 3, practical: 3, regular: 1 }),
    thresholds: Object.freeze({ green: 4.6, yellow: 3.6, orange: 2.6 })
  });
  const SETTINGS_ATTRIBUTE = 'data-dnevnik-average-settings';
  const SETTINGS_KEY = 'preferences';

  function validThresholds({ green, yellow, orange }) {
    return [green, yellow, orange].every(value => Number.isFinite(value) && value >= 1 && value <= 5) &&
      green > yellow && yellow > orange;
  }

  function normalizeSettings(input) {
    const weights = { ...DEFAULT_SETTINGS.weights };
    for (const key of Object.keys(weights)) {
      const value = input?.weights?.[key];
      if (Number.isFinite(value) && value > 0) weights[key] = value;
    }
    const thresholds = { ...DEFAULT_SETTINGS.thresholds, ...input?.thresholds };
    return { weights, thresholds: validThresholds(thresholds) ? {
      green: thresholds.green, yellow: thresholds.yellow, orange: thresholds.orange
    } : { ...DEFAULT_SETTINGS.thresholds } };
  }

  function classify(text) {
    const normalized = String(text || '').toLowerCase().replace(/ё/g, 'е');
    if (/контрольн|\bcontrol(?:[-_ ]?work)?\b|(?:^|[^а-я])к\s*\.?\s*р\s*\.?(?:$|[^а-я])/u.test(normalized)) return 'control';
    if (/проверочн|\bcheck[-_ ]?work\b|(?:^|[^а-я])п\s*\.?\s*р\s*\.?(?:$|[^а-я])/u.test(normalized)) return 'check';
    if (/(?:^|[^а-я])тест[а-я]*(?:$|[^а-я])|\btest\b/u.test(normalized)) return 'test';
    if (/практическ|\bpractical\b/u.test(normalized)) return 'practical';
    if (/самостоятельн|домашн|классн|ответ|диктант|сочинен|изложен|лабораторн|работа на уроке|обычн|устн|письменн/u.test(normalized)) return 'regular';
    return 'unknown';
  }

  function calculate(marks, weights = DEFAULT_SETTINGS.weights) {
    const counts = { control: 0, check: 0, test: 0, practical: 0, regular: 0, unknown: 0 };
    let sum = 0;
    let weightSum = 0;
    for (const { value, type } of marks) {
      if (!Number.isInteger(value) || value < 1 || value > 5) continue;
      const category = Object.hasOwn(counts, type) ? type : 'unknown';
      const weight = weights[category === 'unknown' ? 'regular' : category];
      sum += value * weight;
      weightSum += weight;
      counts[category]++;
    }
    return { average: weightSum ? sum / weightSum : null, counts };
  }

  function gradeColor(average, thresholds = DEFAULT_SETTINGS.thresholds) {
    const displayed = Number(average.toFixed(2));
    if (displayed >= thresholds.green) return 'green';
    if (displayed >= thresholds.yellow) return 'yellow';
    if (displayed >= thresholds.orange) return 'orange';
    return 'red';
  }

  return { DEFAULT_SETTINGS, SETTINGS_ATTRIBUTE, SETTINGS_KEY, validThresholds, normalizeSettings, classify, calculate, gradeColor };
})();

if (typeof module !== 'undefined') module.exports = DnevnikAverage;
