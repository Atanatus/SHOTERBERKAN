(() => {
  const panel = document.getElementById('vaultModal');
  const buttons = panel.querySelectorAll('.codex-nav button');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const tab of buttons) {
        const active = tab === button;
        document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
        tab.setAttribute('aria-pressed', String(active));
      }
      panel.scrollTop = 0;
      const previous = panel.querySelector('.mobile-pager button');
      while (previous && !previous.disabled) previous.click();
    });
  }
})();
