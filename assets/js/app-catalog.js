(() => {
  const systemTheme = matchMedia('(prefers-color-scheme: dark)');
  function applyTheme() {
    let preference;
    try { preference = localStorage.getItem('theme'); } catch { return; }
    const dark = preference === 'dark' || (preference === 'system' && systemTheme.matches);
    if (dark) document.documentElement.dataset.theme = 'dark';
    else delete document.documentElement.dataset.theme;
  }
  applyTheme();
  systemTheme.addEventListener?.('change', applyTheme);
  window.addEventListener('storage', applyTheme);

  const filters = document.querySelector('.catalog__filters');
  const buttons = [...filters.querySelectorAll('button')];
  const entries = document.querySelectorAll('.entry');

  function selectCategory(value) {
    const selected = buttons.some(button => button.dataset.filter === value) ? value : 'all';
    buttons.forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === selected));
    entries.forEach(entry => {
      entry.hidden = selected !== 'all' && entry.dataset.kind !== selected;
    });
  }

  function restore() {
    selectCategory(new URLSearchParams(location.search).get('category'));
  }

  filters.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.getAttribute('aria-pressed') === 'true') return;
    const category = button.dataset.filter;
    const url = new URL(location.href);
    if (category === 'all') url.searchParams.delete('category');
    else url.searchParams.set('category', category);
    url.hash = '';
    history.replaceState(history.state, '', url);
    selectCategory(category);
  });

  restore();
  window.addEventListener('popstate', restore);
  filters.hidden = false;

  const dialog = document.querySelector('.catalog-preview');
  if (!dialog.showModal) return;
  const heading = dialog.querySelector('h2');
  const stage = dialog.querySelector('.catalog-preview__media');

  function preview(event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    const link = event.currentTarget;
    const title = link.closest('.entry').querySelector('h2').textContent;
    heading.textContent = title + ' · ' + link.querySelector('span').textContent;
    const { poster, alt } = link.dataset;
    const media = document.createElement(poster ? 'video' : 'img');
    if (poster) {
      media.controls = true;
      media.playsInline = true;
      media.poster = poster;
      media.setAttribute('aria-label', heading.textContent);
    } else {
      media.alt = alt;
    }
    media.addEventListener('error', () => {
      if (!stage.contains(media)) return;
      const fallback = document.createElement('a');
      fallback.href = link.href;
      fallback.textContent = '원본 파일 열기';
      stage.replaceChildren(fallback);
    }, { once: true });
    stage.replaceChildren(media);
    media.src = link.href;
    dialog.showModal();
    if (poster) media.play().catch(() => { /* Native controls remain available. */ });
  }

  document.querySelectorAll('.entry__preview').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', preview);
  });

  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });

  dialog.addEventListener('close', () => {
    const video = stage.querySelector('video');
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    stage.replaceChildren();
  });
})();
