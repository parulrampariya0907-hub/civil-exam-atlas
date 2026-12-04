(() => {
  'use strict';

  const key = 'atlas-theme';
  const root = document.documentElement;
  let launcher;
  try {
    if (window.frameElement?.matches('body > iframe[id]') && parent.document.getElementById('home')) {
      launcher = parent.document.documentElement;
    }
  } catch {
    // A standalone page may be framed by a different origin.
  }
  const frames = [...document.querySelectorAll('body > iframe')];

  function currentTheme() {
    if (launcher?.dataset.theme) return launcher.dataset.theme;

    try {
      return localStorage.getItem(key) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  }

  function setTheme(doc, theme) {
    doc.documentElement.dataset.theme = theme;
    if (doc.body) doc.body.dataset.theme = theme;
  }

  setTheme(document, currentTheme());
  if (launcher) return;

  const toggle = document.createElement('button');
  toggle.id = 'atlas-stratiform';
  toggle.type = 'button';
  toggle.setAttribute('role', 'switch');
  toggle.setAttribute('aria-label', 'Dark theme');

  const stack = document.createElement('span');
  stack.className = 'slab-stack';
  stack.setAttribute('aria-hidden', 'true');
  for (let layer = -2; layer <= 2; layer++) {
    const slab = document.createElement('span');
    slab.className = 'slab';
    slab.style.setProperty('--layer', layer);
    slab.style.setProperty('--stack-order', 2 - layer);
    const face = document.createElement('span');
    face.className = 'slab-face';
    slab.append(face);
    stack.append(slab);
  }
  toggle.append(stack);
  toggle.setAttribute('aria-checked', String(root.dataset.theme === 'dark'));

  const slot = document.querySelector('#atlas-navigation .atlas-nav-mode');
  if (slot) {
    const home = document.getElementById('home');
    const guideRow = home?.querySelector('.guide-row');
    const homeSlot = guideRow ? document.createElement('span') : null;
    if (homeSlot) {
      homeSlot.className = 'atlas-home-mode';
      guideRow.append(homeSlot);
    }

    function placeToggle() {
      const destination = homeSlot && !home.hidden ? homeSlot : slot;
      if (toggle.parentElement !== destination) destination.append(toggle);
    }

    placeToggle();
    if (homeSlot) window.addEventListener('hashchange', placeToggle);
  } else {
    const skip = document.querySelector('body > a.skip');
    if (skip) skip.after(toggle);
    else document.body.prepend(toggle);
  }

  function update(theme) {
    setTheme(document, theme);
    toggle.setAttribute('aria-checked', String(theme === 'dark'));
    for (const frame of frames) {
      if (!frame.hasAttribute('src') && !frame.hasAttribute('srcdoc')) continue;
      const doc = frame.contentDocument;
      if (doc?.body) setTheme(doc, theme);
    }
  }

  let switchTimer;
  toggle.addEventListener('click', () => {
    clearTimeout(switchTimer);
    toggle.setAttribute('data-switching', '');
    const theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    update(theme);
    try {
      localStorage.setItem(key, theme);
    } catch {
      // The switch still works for this visit when storage is unavailable.
    }
    switchTimer = setTimeout(() => toggle.removeAttribute('data-switching'), 1150);
  });

  window.addEventListener('storage', (event) => {
    if (event.key !== key && event.key !== null) return;
    clearTimeout(switchTimer);
    toggle.removeAttribute('data-switching');
    update(currentTheme());
  });

  if (slot) return;

  const topControls = document.querySelectorAll('#tour-launch, body > header :is(a,button)');
  function positionToggle() {
    const narrow = window.matchMedia('(max-width: 560px)').matches;
    const gap = narrow ? 2 : 4;
    const bounds = toggle.getBoundingClientRect();
    const obstacles = Array.from(topControls, (control) => control.getBoundingClientRect())
      .filter((rect) => rect.height && rect.right + gap > bounds.left && rect.left - gap < bounds.right)
      .sort((a, b) => a.top - b.top);
    let top = narrow ? 0 : 3;
    for (const rect of obstacles) {
      if (rect.top < top + bounds.height + gap && rect.bottom + gap > top) {
        top = Math.ceil(rect.bottom + gap);
      }
    }
    toggle.style.setProperty('--toggle-top', top + 'px');
  }

  positionToggle();
  window.addEventListener('resize', positionToggle, { passive: true });
  window.addEventListener('hashchange', positionToggle);
  document.fonts?.ready.then(positionToggle);
})();
