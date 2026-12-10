(() => {
  const root = document.documentElement;
  let pending = false;
  function updateEdges() {
    pending = false;
    const scroller = document.scrollingElement;
    const remaining = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop;
    root.style.setProperty('--atlas-edge-top', String(Math.max(0, Math.min(1, scroller.scrollTop / 28))));
    root.style.setProperty('--atlas-edge-bottom', String(Math.max(0, Math.min(1, remaining / 28))));
  }
  function scheduleEdges() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(updateEdges);
  }
  addEventListener('scroll', scheduleEdges, { passive: true });
  addEventListener('resize', scheduleEdges, { passive: true });
  new ResizeObserver(scheduleEdges).observe(document.body);
  scheduleEdges();
})();
(() => {
  'use strict';

  const header = document.getElementById('atlas-navigation');
  if (!header) return;
  const root = document.documentElement;
  const isLauncher = Boolean(document.getElementById('home'));
  if (!isLauncher && !root.classList.contains('atlas-standalone')) {
    root.dataset.atlasEmbedded = '';
    return;
  }
  root.dataset.atlasNavReady = '';

  const frames = Array.from(document.querySelectorAll('body > iframe[id]'));
  const actions = [
    { button: header.querySelector('.atlas-nav-sources'), opener: '.open-source', closer: '#close-source', dialog: 'source-dialog' },
    { button: header.querySelector('.atlas-nav-histogram'), opener: '.hist-open', closer: '.hist-close', dialog: 'atlas-histogram' },
  ];

  function subjectDocument() {
    if (!isLauncher) return document;
    const frame = frames.find((candidate) => !candidate.hidden && (candidate.hasAttribute('src') || candidate.hasAttribute('srcdoc')));
    return frame?.contentDocument;
  }

  // Call the subject's original controls, including its existing dialog handlers.
  function refreshActions() {
    const doc = subjectDocument();
    for (const { button, opener } of actions) {
      button.disabled = !doc?.querySelector(opener);
    }
  }

  for (const action of actions) {
    action.button.addEventListener('click', () => {
      const doc = subjectDocument();
      const dialog = doc?.getElementById(action.dialog);
      if (!dialog || dialog.open) return;
      for (const other of actions) {
        if (other !== action && doc.getElementById(other.dialog)?.open) doc.querySelector(other.closer)?.click();
      }
      doc.querySelector(action.opener)?.click();
      if (dialog.open) {
        dialog.addEventListener('close', () => {
          if (subjectDocument() === doc && !actions.some((item) => doc.getElementById(item.dialog)?.open)) {
            action.button.focus({ preventScroll: true });
          }
        }, { once: true });
      }
    });
  }

  if (isLauncher) {
    function onSubjectChange() {
      for (const frame of frames) {
        if (frame.hidden) frame.contentDocument?.getElementById('source-dialog')?.close();
      }
      refreshActions();
    }
    for (const frame of frames) frame.addEventListener('load', refreshActions);
    window.addEventListener('hashchange', onSubjectChange);
  }
  refreshActions();

  const canvas = header.querySelector('.atlas-nav-field');
  const context = canvas.getContext('2d');
  if (!context) return;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const subjects = header.querySelector('.atlas-nav-subjects');
  let frame = 0;
  let last = 0;
  let target = 0;
  let strength = 0;
  let center = 0;
  let haveCenter = false;

  function retarget() {
    const active = subjects.querySelector('[aria-current]');
    strength = active ? 1 : 0;
    if (active) {
      const bounds = active.getBoundingClientRect();
      target = bounds.left + bounds.width / 2 - canvas.getBoundingClientRect().left;
      if (!haveCenter || reducedMotion.matches) center = target;
      haveCenter = true;
    }
  }

  const strata = {
    light: ['#f9e8df', '#eacfc2', '#e3bcae', '#d3a498'],
    dark: ['#3a2630', '#503640', '#62434a', '#583a43'],
  };

  let field = 0;
  function draw(now) {
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const { width, height } = bounds;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    const backingWidth = Math.round(width * ratio);
    const backingHeight = Math.round(height * ratio);
    if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
      canvas.width = backingWidth;
      canvas.height = backingHeight;
    }
    const elapsed = Math.min(64, now - last);
    const easing = reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed / 145);
    center += (target - center) * easing;
    field += (strength - field) * easing;
    last = now;

    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    const dark = root.dataset.theme === 'dark';
    const time = reducedMotion.matches ? 0 : now / 1000;
    const radius = width < 600 ? 40 : 85;
    const palette = strata[dark ? 'dark' : 'light'];
    const levelGap = height / (palette.length + 1);
    const reflection = context.createLinearGradient(
      center - radius, 0, center + radius, 0,
    );
    reflection.addColorStop(0, dark ? '#fac5b51d' : '#945e542f');
    reflection.addColorStop(.5, dark ? '#ffe2d2b8' : '#fff5ebed');
    reflection.addColorStop(1, dark ? '#fac5b51d' : '#945e542f');

    for (let layer = 0; layer < palette.length; layer++) {
      const level = (layer + 1) * levelGap;
      const edge = new Path2D();
      for (let x = 0; x <= width + 4; x += 4) {
        const distance = (x - center) / radius;
        const pressure = Math.exp(-2.55 * distance * distance) * field;
        const base = level + 3.6 * Math.sin(x * .009 - time * .58 + layer * .43)
          + 1.5 * Math.cos(x * .019 + time * .32 + layer * .22);
        const vertical = (base - height * .5) / (height * .26);
        const displaced = base + pressure * 23 * Math.tanh(vertical * 1.75)
          * Math.exp(-vertical * vertical * .32);
        if (x === 0) edge.moveTo(x, displaced);
        else edge.lineTo(x, displaced);
      }
      const band = new Path2D(edge);
      band.lineTo(width + 4, height);
      band.lineTo(0, height);
      band.closePath();
      context.fillStyle = palette[layer];
      context.globalAlpha = dark ? .43 : .48;
      context.fill(band);
      context.globalAlpha = 1;

      context.lineWidth = field > .15 ? .9 : .55;
      context.strokeStyle = field > .15 ? reflection : dark ? '#fac5b53d' : '#945e542f';
      context.stroke(edge);
    }
  }

  function tick(now) {
    frame = 0;
    if (document.hidden || reducedMotion.matches || !header.getClientRects().length) return;
    if (now - last > 30) draw(now);
    frame = requestAnimationFrame(tick);
  }

  function refresh() {
    retarget();
    if (!document.hidden && !reducedMotion.matches && header.getClientRects().length) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    draw(performance.now());
  }

  new ResizeObserver(refresh).observe(header);
  new MutationObserver(refresh).observe(subjects, {
    attributes: true, attributeFilter: ['aria-current'], subtree: true,
  });
  new MutationObserver(refresh).observe(root, {
    attributes: true, attributeFilter: ['data-theme'],
  });
  document.addEventListener('visibilitychange', refresh);
  reducedMotion.addEventListener('change', refresh);
  refresh();
})();
