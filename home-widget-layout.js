/* Shared page anchors for movable Home widgets; viewport changes never rewrite them. */
(() => {
  'use strict';
  const pageWidth = () => document.documentElement.clientWidth || innerWidth;
  function frame() {
    const body = document.body.getBoundingClientRect();
    const content = (document.querySelector('.main-content') || document.body).getBoundingClientRect();
    return { left: content.left - body.left, top: content.top - body.top, width: Math.max(1, content.width) };
  }
  function capture({ left, top, width }) {
    const area = frame();
    const inContent = top >= area.top;
    return {
      version: 1,
      center: (left + width / 2 - area.left) / area.width,
      top: top - (inContent ? area.top : 0),
      region: inContent ? 'content' : 'page'
    };
  }
  function restore(anchor, width) {
    if (anchor?.version !== 1 || !Number.isFinite(anchor.center) || !Number.isFinite(anchor.top) ||
        !['content', 'page'].includes(anchor.region)) return null;
    const area = frame();
    return {
      left: Math.max(0, Math.min(area.left + anchor.center * area.width - width / 2, pageWidth() - width)),
      top: Math.max(0, (anchor.region === 'content' ? area.top : 0) + anchor.top)
    };
  }
  window.CEPHomeWidgetLayout = Object.freeze({ capture, restore, pageWidth });
})();
