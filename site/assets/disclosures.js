// Keep the active section and its ancestors open, including a question list
// while the reader opens a nested numerical problem.
(() => {
  function closeOutside(target) {
    for (const details of document.querySelectorAll('details[open]')) {
      if (!details.contains(target)) details.open = false;
    }
    for (const button of document.querySelectorAll('.q-toggle[aria-expanded="true"]')) {
      const list = button.closest('.topic')?.querySelector('.questions');
      if (!button.contains(target) && !list?.contains(target)) button.click();
    }
    const filters = document.querySelector('#mobile-filters[aria-expanded="true"]');
    if (filters && !target.closest('.controls')) filters.click();
  }
  document.addEventListener('click', event => {
    // Programmatic closing clicks run the subject's original state handlers.
    if (!event.isTrusted) return;
    const control = event.target.closest('summary,button,a,select,input');
    if (control) closeOutside(control);
  }, true);
})();
