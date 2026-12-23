// Hero: beelden stilzetten en weer laten wisselen
const hero = document.querySelector('.hero');
const pauze = hero.querySelector('.hero__pauze');
pauze.addEventListener('click', () => {
  const stil = hero.classList.toggle('hero--stil');
  pauze.setAttribute('aria-label', stil ? 'Beelden laten wisselen' : 'Beelden stilzetten');
});
