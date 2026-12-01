(() => {
  'use strict';

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine) and (forced-colors: none)');
  const root = document.documentElement;
  const progress = document.getElementById('reading-progress');
  const cursor = document.getElementById('career-cursor');
  const nav = Array.from(document.querySelectorAll('[data-nav]'), link => ({
    link, section: document.getElementById(link.dataset.nav),
  })).filter(({ section }) => section);
  let activeLink, pointerEvent, spotlight, frame = 0;

  function queue() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function update() {
    frame = 0;
    const height = root.clientHeight;
    let nextLink;
    const range = root.scrollHeight - height;
    for (const { link, section } of nav) {
      if (section.getBoundingClientRect().top <= height * .34) nextLink = link;
    }
    if (range > 0 && scrollY >= range - 1) nextLink = nav.at(-1)?.link;
    if (activeLink !== nextLink) {
      activeLink?.removeAttribute('aria-current');
      nextLink?.setAttribute('aria-current', 'location');
      activeLink = nextLink;
    }

    if (!motion.matches) return;
    progress?.style.setProperty('--page-progress', range > 0 ? scrollY / range : 0);

    if (pointerEvent) {
      const { clientX: x, clientY: y, target } = pointerEvent;
      pointerEvent = null;
      const nextSpotlight = target.closest('[data-spotlight]');
      if (spotlight !== nextSpotlight) spotlight?.classList.remove('is-spotted');
      spotlight = nextSpotlight;
      if (spotlight) {
        const rect = spotlight.getBoundingClientRect();
        spotlight.style.setProperty('--spot-x', `${x - rect.left}px`);
        spotlight.style.setProperty('--spot-y', `${y - rect.top}px`);
        spotlight.classList.add('is-spotted');
      }
      cursor.style.setProperty('--cursor-x', `${x}px`);
      cursor.style.setProperty('--cursor-y', `${y}px`);
      cursor.classList.add('is-active');
      cursor.classList.toggle('is-link', Boolean(target.closest('a')));
    }
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!motion.matches) return;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        target.classList.add('is-revealed');
      }
    });
    for (const node of document.querySelectorAll('[data-reveal]')) observer.observe(node);
  }

  function clearPointer() {
    pointerEvent = null;
    cursor?.classList.remove('is-active', 'is-link');
    spotlight?.classList.remove('is-spotted');
    spotlight = null;
  }
  if (cursor) {
    document.addEventListener('pointermove', event => {
      if (!motion.matches || !pointer.matches || event.pointerType !== 'mouse') return;
      pointerEvent = event;
      queue();
    }, { passive: true });
    root.addEventListener('pointerleave', clearPointer);
    window.addEventListener('blur', clearPointer);
    pointer.addEventListener('change', clearPointer);
  }
  motion.addEventListener('change', () => {
    if (!motion.matches) clearPointer();
    queue();
  });
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(document.body);
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  window.addEventListener('pageshow', queue);
  queue();
})();
