(() => {
  if (!('IntersectionObserver' in window)) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function finishEntry(event) {
    if (event.animationName === 'enter-reading-view') {
      event.target.classList.remove('entry-arriving');
    }
  }
  document.addEventListener('animationend', finishEntry);
  document.addEventListener('animationcancel', finishEntry);

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const component = entry.target;
      component.classList.remove('entry-pending');
      observer.unobserve(component);
      if (!reducedMotion.matches && !component.matches(':focus-within, :target')) {
        component.classList.add('entry-arriving');
      }
    }
  }, { rootMargin: '0px 0px -16px 0px' });

  const components = document.querySelectorAll([
    '.portfolio-project',
    '.portfolio-background > section',
    '.project-page-list > *',
    '.kosum-abstract > *',
    '.kosum-section > :is(h2, p, div)'
  ].join(', '));

  for (const component of components) {
    if (component.getBoundingClientRect().top < window.innerHeight) continue;
    component.classList.add('entry-pending');
    observer.observe(component);
  }
})();
