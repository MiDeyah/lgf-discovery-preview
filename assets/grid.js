// Layout grid overlay: press G to show or hide. Remembers the choice; ?grid in the URL also shows it.
(() => {
  'use strict';
  const KEY = 'lgf-grid';
  let overlay = null;

  function build() {
    overlay = document.createElement('div');
    overlay.className = 'grid-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.hidden = true;
    overlay.innerHTML = `<div class="grid-overlay-columns">${'<i></i>'.repeat(24)}</div><span class="grid-overlay-label"></span>`;
    document.body.appendChild(overlay);
  }

  function describe() {
    const style = getComputedStyle(document.documentElement);
    const columns = parseInt(style.getPropertyValue('--grid-columns'), 10);
    const gutter = style.getPropertyValue('--grid-gutter').trim();
    const margin = style.getPropertyValue('--grid-margin').trim();
    // Only the active number of columns is shown; the rest stay in the DOM for the larger breakpoints.
    [...overlay.querySelectorAll('i')].forEach((column, index) => { column.style.display = index < columns ? '' : 'none'; });
    overlay.querySelector('.grid-overlay-label').textContent =
      `${columns} col · ${gutter} gutter · ${margin} margin · ${window.innerWidth}px`;
  }

  function show(visible) {
    if (!overlay) build();
    overlay.hidden = !visible;
    if (visible) describe();
    try { localStorage.setItem(KEY, visible ? '1' : '0'); } catch {}
  }

  const typing = target => target.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]');

  document.addEventListener('keydown', event => {
    if (event.key !== 'g' && event.key !== 'G') return;
    if (event.metaKey || event.ctrlKey || event.altKey || event.repeat || typing(event.target)) return;
    show(!overlay || overlay.hidden);
  });
  window.addEventListener('resize', () => { if (overlay && !overlay.hidden) describe(); });

  let stored = null;
  try { stored = localStorage.getItem(KEY); } catch {}
  if (new URLSearchParams(location.search).has('grid') || stored === '1') show(true);
})();
