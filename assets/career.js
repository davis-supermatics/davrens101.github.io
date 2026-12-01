(() => {
  'use strict';

  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const root = document.documentElement;
  const progress = document.getElementById('reading-progress');
  const nav = Array.from(document.querySelectorAll('[data-nav]'), link => ({
    link, section: document.getElementById(link.dataset.nav),
  }));
  const counters = new Map();
  let activeLink, frame = 0;
  const home = document.body.classList.contains('home-page');

  if (home) {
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

  motion.addEventListener('change', () => {
    setScreenMotion();
    if (!motion.matches) {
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
