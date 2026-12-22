'use strict';

(() => {
  const { calculate, gradeColor, normalizeSettings, SETTINGS_ATTRIBUTE } = DnevnikAverage;
  const { read } = DnevnikEstimateType;
  const badgeClass = 'dnevnik-average-badge';
  const mid = '.date-grid__container_position_middle .date-grid__table';
  const right = '.date-grid__container_position_right .date-grid__table';
  let pending = false;

  function markOf(host) {
    const mark = host.querySelector('.estimate__value')?.textContent.trim();
    if (!/^[1-5]$/.test(mark || '')) return null;
    return { value: Number(mark), type: read(host, mark) };
  }

  function settingsFromPage() {
    try {
      return normalizeSettings(JSON.parse(document.documentElement.getAttribute(SETTINGS_ATTRIBUTE) || 'null'));
    } catch {
      return normalizeSettings(null);
    }
  }

  function updateBadge(container, marks, settings) {
    const { weights, thresholds } = settings;
    const result = calculate(marks, weights);
    let badge = container.querySelector(`.${badgeClass}`);
    if (result.average === null) {
      badge?.remove();
      container.classList.remove('dnevnik-average-total-cell');
      return;
    }
    container.classList.add('dnevnik-average-total-cell');
    if (!badge) {
      badge = document.createElement('span');
      badge.className = badgeClass;
      container.append(badge);
    }
    const average = Number(result.average.toFixed(2));
    const grade = gradeColor(average, thresholds);
    const uncertain = result.counts.unknown > 0;
    const text = `${uncertain ? '≈' : ''}${average.toFixed(2).replace('.', ',')}`;
    const title = `Средний балл: ${text}\nКонтрольные (×${weights.control}): ${result.counts.control}\nПроверочные (×${weights.check}): ${result.counts.check}\nТесты (×${weights.test}): ${result.counts.test}\nПрактические (×${weights.practical}): ${result.counts.practical}\nОбычные (×${weights.regular}): ${result.counts.regular}\nТип недоступен (×${weights.regular}): ${result.counts.unknown}\nУчтены все загруженные оценки текущего периода.`;
    if (badge.textContent !== text) badge.textContent = text;
    if (badge.dataset.grade !== grade) badge.dataset.grade = grade;
    if (badge.title !== title) badge.title = title;
    badge.setAttribute('aria-label', title.replace(/\n/g, '. '));
  }

  function render() {
    pending = false;
    if (!location.pathname.startsWith('/estimate')) return;
    const settings = settingsFromPage();
    for (const table of document.querySelectorAll(mid)) {
      const grid = table.closest('.date-grid');
      const totalTable = grid?.querySelector(right);
      if (!totalTable) continue;
      // Fixed and scrollable sections have the same subject order. The middle
      // table contains all dates in the current period, including off-screen dates.
      const markRows = [...table.querySelectorAll('tbody > tr.date-grid__row:not(.date-grid__row_footer_true)')];
      const totalRows = [...totalTable.rows].filter(row => row.querySelector('feature-estimate-cell') && row.querySelector('feature-missed-day-cell'));
      if (!markRows.length || markRows.length !== totalRows.length) continue;
      for (const [index, row] of markRows.entries()) {
        const marks = [...row.querySelectorAll('feature-estimate-cell feature-estimate')].map(markOf).filter(Boolean);
        const target = totalRows[index].querySelector('feature-estimate-cell')?.closest('td');
        if (target) updateBadge(target, marks, settings);
      }
    }
  }

  function schedule() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(render);
    }
  }

  const observer = new MutationObserver(records => {
    for (const record of records) {
      if (record.target instanceof Element && record.target.closest(`.${badgeClass}`)) continue;
      if (record.type === 'childList') {
        const changes = [...record.addedNodes, ...record.removedNodes];
        if (changes.length && changes.every(node => node instanceof Element && node.classList.contains(badgeClass))) continue;
      }
      schedule();
      break;
    }
  });

  observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: [SETTINGS_ATTRIBUTE] });
  schedule();
  // One short retry handles components whose inputs are assigned after rendering.
  setTimeout(schedule, 300);
  setTimeout(schedule, 1000);
})();
