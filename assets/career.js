(() => {
  'use strict';

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const pointer = matchMedia('(hover: hover) and (pointer: fine) and (forced-colors: none)');
  const root = document.documentElement;
  const progress = document.getElementById('reading-progress');
  const portrait = document.querySelector('.hero-portrait');
  const cursor = document.getElementById('career-cursor');
  const nav = Array.from(document.querySelectorAll('[data-nav]'), link => ({
    link, section: document.getElementById(link.dataset.nav),
  }));
  const parallax = document.querySelectorAll('[data-parallax]');
  const counters = new Map();
  let activeLink, pointerEvent, spotlight, frame = 0;
  const home = document.body.classList.contains('home-page');

  if (home) {
    for (const node of document.querySelectorAll('.career-main [data-v5], .career-main .hero-portrait, .contact-links > li')) {
      if (!node.parentElement.closest('[data-reveal], [data-v7]')) node.setAttribute('data-reveal', '');
    }
    for (const node of document.querySelectorAll('.career-main [data-reveal]')) {
      let index = 0;
      for (let sibling = node.previousElementSibling; sibling; sibling = sibling.previousElementSibling) {
        if (sibling.hasAttribute('data-reveal')) index++;
      }
      node.style.setProperty('--i', Math.min(index, 8));
    }
  }

  function setScreenMotion() {
    root.classList.toggle('v7-motion', home && motion.matches && 'IntersectionObserver' in window);
  }
  setScreenMotion();

  function queue() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function update(now) {
    frame = 0;
    const height = root.clientHeight;
    let nextLink;
    for (const { link, section } of nav) {
      if (section.getBoundingClientRect().top <= height * .34) nextLink = link;
    }
    if (activeLink !== nextLink) {
      activeLink?.removeAttribute('aria-current');
      nextLink?.setAttribute('aria-current', 'true');
      activeLink = nextLink;
    }

    if (!motion.matches) return;
    const range = root.scrollHeight - height;
    progress?.style.setProperty('--page-progress', range > 0 ? scrollY / range : 0);
    for (const node of parallax) {
      const rect = node.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > height) continue;
      const offset = Math.min(1, Math.max(-1, (height / 2 - rect.top - rect.height / 2) / height));
      node.style.setProperty('--parallax-y', `${offset * 11}px`);
    }

    if (pointerEvent) {
      const { clientX: x, clientY: y, target } = pointerEvent;
      pointerEvent = null;
      if (portrait?.contains(target)) {
        const rect = portrait.getBoundingClientRect();
        portrait.style.setProperty('--portrait-x', `${((x - rect.left) / rect.width - .5) * 8}px`);
        portrait.style.setProperty('--portrait-y', `${((y - rect.top) / rect.height - .5) * 8}px`);
      } else {
        portrait?.style.removeProperty('--portrait-x');
        portrait?.style.removeProperty('--portrait-y');
      }
      if (cursor) {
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

    for (const [node, count] of counters) {
      count.start ??= now;
      const t = Math.min((now - count.start) / 420, 1);
      const value = String(Math.round(count.value * (1 - (1 - t) ** 3)));
      if (node.textContent !== value) node.textContent = value;
      if (t === 1) counters.delete(node);
    }
    if (counters.size) queue();
  }

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!motion.matches) return;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (target.hasAttribute('data-reveal')) target.classList.add('is-revealed');
        if (target.hasAttribute('data-count')) counters.set(target, { value: Number(target.textContent), start: null });
      }
      if (counters.size) queue();
    }, { rootMargin: '0px 0px -10% 0px' });
    for (const node of document.querySelectorAll('[data-reveal], [data-count]')) observer.observe(node);
  }

  function clearPointer() {
    pointerEvent = null;
    portrait?.style.removeProperty('--portrait-x');
    portrait?.style.removeProperty('--portrait-y');
    cursor?.classList.remove('is-active', 'is-link');
    spotlight?.classList.remove('is-spotted');
    spotlight = null;
  }
  if (portrait || cursor) {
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
    setScreenMotion();
    if (!motion.matches) {
      clearPointer();
      for (const [node, count] of counters) node.textContent = count.value;
      counters.clear();
    }
    queue();
  });
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(document.body);
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  window.addEventListener('pageshow', queue);
  queue();
})();
