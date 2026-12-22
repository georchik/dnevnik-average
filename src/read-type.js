'use strict';

// The journal's Angular estimate component already holds the work type before
// the tooltip is opened. Reading that component does not open the tooltip.
const DnevnikEstimateType = (() => {
  const { classify } = DnevnikAverage;

  function lView(element) {
    const context = element?.__ngContext__;
    return Array.isArray(context) ? context : context?.lView;
  }

  function componentFor(host, mark) {
    // Angular 9's view context is stored at index 8. The saved journal's
    // Angular runtime also associates the root element with that same view.
    const root = host.querySelector('.estimate');
    const view = lView(root);
    const parentView = lView(host);
    const candidates = [view?.[8], host.__ngContext__?.component];
    if (Array.isArray(parentView)) {
      for (const child of parentView) {
        if (Array.isArray(child) && child[0] === host) candidates.push(child[8]);
        if (child?.el?.nativeElement === host) candidates.push(child);
      }
    }
    // Angular publishes a component accessor when debug tools are enabled.
    try {
      if (typeof globalThis.ng?.getComponent === 'function') candidates.push(globalThis.ng.getComponent(host));
    } catch { /* The production build may omit debugging helpers. */ }

    return candidates.find(component => component?.block === 'estimate' &&
      String(component.estimate?.value).trim() === mark &&
      typeof component.estimate?.hint === 'string');
  }

  function fromHint(hint) {
    // The application formats the hint as type, optional date, and optional
    // teacher comment. Only the leading work type determines the weight.
    const label = hint.split(/\s+-\s+|\.\s+/u)[0].trim();
    const type = classify(label);
    return type === 'unknown' ? 'regular' : type;
  }

  function read(host, mark) {
    const component = componentFor(host, mark);
    if (component) return fromHint(component.estimate.hint);

    // An ordinary title or explicit data attribute is also supported if the
    // journal changes its tooltip implementation in a subsequent version.
    for (const element of [host, host.querySelector('.estimate'), host.querySelector('.estimate__value')]) {
      if (!element) continue;
      for (const attribute of ['title', 'data-original-title', 'data-tooltip', 'data-work-type', 'aria-label']) {
        const hint = element.getAttribute(attribute);
        if (hint && /[а-яё]{2}/i.test(hint)) {
          const type = classify(hint);
          if (type !== 'unknown') return type;
        }
      }
    }
    return 'unknown';
  }

  return { read, fromHint };
})();
