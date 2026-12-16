/* Faraway design system — layers (Refinement 12). What every modal surface needs and used to carry
   itself: the full-screen menu (app.js), the conversation (conversation.js), the Experience Detail
   and the Settings sheet (experience-detail.js). No DOM of its own, no styles, no global listeners:
   each surface calls these from its own handlers, so there is nothing to tear down.

   FarawayLayer.pageLock({keep, flag})   the page behind a layer: inert, unscrollable, and back where
                                         it was. keep(element) -> true for the body children that stay
                                         usable; flag is the html class whose CSS stops the scroll.
     .lock() .unlock()
   FarawayLayer.trapTab(event, container, {outside})
                                         Tab and Shift+Tab stay inside. outside(active) -> true when a
                                         focused non-stop (a heading) should wrap backwards to the end.
   FarawayLayer.stops(container)         what Tab can reach right now.
   FarawayLayer.cancelOwned(root)        cancels a surface's own Web Animations. CSS animations and
                                         transitions inside it are not ours: a cancelled CSS animation
                                         stays gone (it froze the orb, Refinement 14.2).
   FarawayLayer.reduced()                prefers-reduced-motion, read at the moment of use. */
(() => {
  'use strict';
  const FOCUSABLE = 'a[href], button:not([disabled]), summary, input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // A closed disclosure's content still has boxes in Chrome; only its summary can take focus (14.3).
  const folded = element => {
    const details = element.closest('details');
    return Boolean(details && !details.open && !element.closest('summary'));
  };
  const stops = container => [...container.querySelectorAll(FOCUSABLE)].filter(element =>
    element.getClientRects().length && getComputedStyle(element).visibility !== 'hidden' && !element.closest('[hidden]') && !folded(element));

  function trapTab(event, container, {outside = () => false} = {}) {
    if (event.key !== 'Tab') return;
    const all = stops(container);
    if (!all.length) return;
    const first = all[0];
    const last = all[all.length - 1];
    const active = document.activeElement;
    if (event.shiftKey && (active === first || outside(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function pageLock({keep, flag}) {
    let silenced = [];
    let scrollTop = 0;
    return Object.freeze({
      lock() {
        scrollTop = window.scrollY;
        document.documentElement.classList.add(flag);
        silenced = [...document.body.children].filter(element => !keep(element) && !element.inert);
        for (const element of silenced) element.inert = true;
      },
      unlock() {
        for (const element of silenced) element.inert = false;
        silenced = [];
        document.documentElement.classList.remove(flag);
        if (Math.abs(window.scrollY - scrollTop) > 1) window.scrollTo({top: scrollTop, behavior: 'instant'});
      },
    });
  }

  function cancelOwned(root) {
    for (const animation of root.getAnimations({subtree: true})) {
      if (!(animation instanceof CSSAnimation) && !(animation instanceof CSSTransition)) animation.cancel();
    }
  }

  window.FarawayLayer = Object.freeze({FOCUSABLE, reduced, stops, trapTab, pageLock, cancelOwned});
})();
