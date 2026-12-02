(() => {
  const steps = [
    ['Choose a subject', 'On the home screen, tap a subject card such as CEM. Its chapter list opens.'],
    ['Pick a chapter', 'Tap a numbered chapter under All chapters to see its topics. Use Most IMP when revision time is short.'],
    ['Open a topic', 'Tap the topic title. Read its book page reference and the short “Book se kya padhein” checklist.'],
    ['Check past questions', 'Under What GTU asked, check the exam session and marks. Expand the question list when more questions are available.'],
    ['Read the original paper', 'Tap the PDF page link beside a question to open the original paper at that page.'],
    ['Explore the histogram', 'Tap Histogram on the subject page. Find a question slot such as Q4A to see which chapters appeared across the five papers.']
  ];
  const dialog = document.getElementById('tour');
  const launch = document.getElementById('tour-launch');
  const next = dialog.querySelector('[data-next]');
  let index = 0;
  function render() {
    dialog.querySelector('small').textContent = 'Quick guide · ' + (index + 1) + ' of ' + steps.length;
    dialog.querySelector('h2').textContent = steps[index][0];
    dialog.querySelector('p').textContent = steps[index][1];
    next.textContent = index === steps.length - 1 ? 'Done' : 'Next';
  }
  function openGuide() { index = 0; render(); dialog.showModal(); }
  next.onclick = () => { if (index === steps.length - 1) dialog.close(); else { index++; render(); } };
  dialog.querySelector('[data-skip]').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    try { localStorage.setItem('atlas-guide-seen','1'); } catch {}
    launch.focus();
  });
  launch.onclick = openGuide;
  try { if (!localStorage.getItem('atlas-guide-seen') && !document.getElementById('home').hidden) openGuide(); } catch {}
})();
