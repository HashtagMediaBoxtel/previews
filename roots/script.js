// Zijpanelen: menu en voorstel aanvragen. <dialog> regelt Escape, de focus en de laag erachter.
document.querySelectorAll('[data-paneel]').forEach((knop) => {
  const paneel = document.getElementById(knop.dataset.paneel);
  knop.addEventListener('click', () => paneel.showModal());
  paneel.querySelector('.paneel__sluit').addEventListener('click', () => paneel.close());
  // Een klik naast het paneel komt binnen op de dialog zelf
  paneel.addEventListener('click', (e) => {
    const r = paneel.getBoundingClientRect();
    if (e.target === paneel && (e.clientX < r.left || e.clientX > r.right)) paneel.close();
  });
});
