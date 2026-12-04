// Fixed mobile panels with explicit pages. Keep the original controls and event handlers.
(() => {
  const mobile = matchMedia('(max-width: 700px), (max-height: 540px) and (max-width: 1000px)');
  const panels = document.querySelectorAll('.modal, #gameover, .fault-panel');
  let cleanups = [];

  function paginate(panel) {
    const header = panel.querySelector(':scope > .modal-header');
    const windowEl = document.createElement('div');
    windowEl.className = 'mobile-window';
    const content = document.createElement('div');
    content.className = 'mobile-content';
    for (const child of [...panel.children]) {
      if (child !== header) content.append(child);
    }
    const nav = document.createElement('div');
    nav.className = 'mobile-pager';
    nav.innerHTML = '<button type="button">Anterior</button><output aria-live="polite"></output><button type="button">Siguiente</button>';
    const [prev, status, next] = nav.children;
    windowEl.append(content);
    panel.append(windowEl, nav);
    panel.classList.add('mobile-pages');
    let page = 0;
    let offsets = [0];

    function show(i) {
      page = Math.max(0, Math.min(i, offsets.length - 1));
      content.style.transform = 'translateY(-' + offsets[page] + 'px)';
      prev.disabled = page === 0;
      next.disabled = page === offsets.length - 1;
      status.value = (page + 1) + ' / ' + offsets.length;
    }
    function layout() {
      if (!panel.clientHeight) { page = 0; return; }
      // Measure the full available height before deciding if a footer is needed.
      nav.hidden = true;
      const total = content.offsetHeight;
      nav.hidden = total <= windowEl.clientHeight + 1;
      const available = windowEl.clientHeight;
      if (!available) return;
      const end = Math.max(0, total - available);
      offsets = [0];
      // Retain a line of context across a break, or a full touch target for a split control.
      const stride = Math.max(1, available - Math.min(56, available / 3));
      for (let y = stride; y < end; y += stride) offsets.push(y);
      if (end > 1) offsets.push(end);
      show(page);
    }
    prev.onclick = () => show(page - 1);
    next.onclick = () => show(page + 1);
    function reveal(control) {
      const field = control.getBoundingClientRect();
      const bounds = windowEl.getBoundingClientRect();
      if (field.top >= bounds.top && field.bottom <= bounds.bottom) return;
      const top = field.top - bounds.top + offsets[page];
      const index = offsets.findIndex(y => top >= y && top + field.height <= y + bounds.height + 1);
      if (index >= 0) show(index);
    }
    content.onfocusin = e => reveal(e.target);
    let layoutFrame = 0;
    const observer = new ResizeObserver(() => {
      if (layoutFrame) return;
      layoutFrame = requestAnimationFrame(() => {
        layoutFrame = 0;
        layout();
        if (content.contains(document.activeElement)) reveal(document.activeElement);
      });
    });
    observer.observe(panel);
    observer.observe(content);
    observer.observe(windowEl);
    layout();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(layoutFrame);
      panel.classList.remove('mobile-pages');
      windowEl.replaceWith(...content.children);
      nav.remove();
    };
  }
  function fitKeyboard() {
    const viewport = window.visualViewport;
    if (mobile.matches && viewport && viewport.scale === 1) {
      document.body.style.setProperty("--mobile-height", viewport.height + "px");
    } else {
      document.body.style.removeProperty("--mobile-height");
    }
  }
  window.visualViewport?.addEventListener("resize", fitKeyboard);
  function apply() {
    fitKeyboard();
    cleanups.forEach(cleanup => cleanup());
    cleanups = mobile.matches ? Array.from(panels, paginate) : [];
  }
  mobile.addEventListener('change', apply);
  apply();
})();
