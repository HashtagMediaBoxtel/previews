// Paginaovergang: komt de bezoeker via een klik van een andere pagina, dan wacht de inkom tot de oude pagina is opgelost.
// Alleen bij de eerste weergave: bij de terugknop staat de pagina er al en hoeft de inkom niet opnieuw.
window.addEventListener('pagereveal', (e) => {
  if (e.viewTransition) document.documentElement.classList.add('na-klik');
}, { once: true });

document.addEventListener('DOMContentLoaded', () => {
  const rustig = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gedrag = rustig ? 'auto' : 'smooth';
  const alle = (kiezer, in_ = document) => [...in_.querySelectorAll(kiezer)];

  // Links naar pagina's die nog ontworpen worden
  alle('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));

  const hero = document.querySelector('.hero');

  // Video in de hero. Weigert de browser het afspelen (energiebesparing op een iPhone), dan blijft het eerste beeld staan.
  const film = hero.querySelector('video');
  if (film && !rustig) film.play().catch(() => film.remove());

  // Zijpanelen
  let open = '', terug;
  const zet = (naam) => {
    if (open) hero.classList.remove('hero--' + open);
    if (naam) hero.classList.add('hero--' + naam);
    open = naam;
    alle('.kop [data-paneel]').forEach((k) => k.setAttribute('aria-expanded', k.dataset.paneel === naam));
    alle('main > :not(.hero), .hero > .kop, .hero > .hero__tekst').forEach((deel) => { deel.inert = !!naam; });
  };
  const sluit = () => { zet(''); if (terug) terug.focus({ preventScroll: true }); };
  alle('[data-paneel]').forEach((knop) => knop.addEventListener('click', () => {
    terug = knop;
    zet(knop.dataset.paneel);
    setTimeout(() => hero.querySelector('.paneel--' + open + ' .paneel__sluit')?.focus(), 60);
  }));
  alle('.paneel__sluit, .paneel__waas').forEach((x) => x.addEventListener('click', sluit));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) sluit(); });

  // Is de menubalk uit beeld gescrold, dan komt hij als lichte balk terug bij omhoog scrollen
  let vorige = scrollY, balk = '';
  addEventListener('scroll', () => {
    const top = hero.getBoundingClientRect().top, stap = scrollY - vorige, was = balk;
    if (top >= 0) balk = '';
    else if (top <= -112 && !balk) balk = 'stil';
    if (balk && stap < -4) balk = 'toon';
    if (balk === 'toon' && stap > 4) balk = 'weg';
    if (Math.abs(stap) > 4) vorige = scrollY;
    if (balk === was) return;
    if (was) hero.classList.remove('hero--' + was);
    if (balk) hero.classList.add('hero--' + balk);
    hero.classList.toggle('hero--vast', !!balk);
  }, { passive: true });

  // Vier omgevingen op de telefoon: de namen en het vegen lopen gelijk
  const omg = document.querySelector('.omg');
  if (omg) {
    const kaarten = [...omg.children], namen = alle('.omg__namen button');
    namen.forEach((n, i) => n.addEventListener('click', () => omg.scrollTo({ left: kaarten[i].offsetLeft - kaarten[0].offsetLeft, behavior: gedrag })));
    omg.addEventListener('scroll', () => {
      // De laatste kaart kan niet helemaal naar links: aan het einde is hij toch de actieve
      const eind = omg.scrollLeft >= omg.scrollWidth - omg.clientWidth - 4;
      const nu = eind ? kaarten.length - 1 : Math.round(omg.scrollLeft / (kaarten[1].offsetLeft - kaarten[0].offsetLeft));
      namen.forEach((n, i) => n.setAttribute('aria-pressed', i === nu));
    }, { passive: true });
  }

  // Drie locaties
  const loc = document.querySelector('.loc');
  alle('.loc__naam button').forEach((knop, _, knoppen) => knop.addEventListener('click', () => {
    knoppen.forEach((k) => { k.setAttribute('aria-pressed', k === knop); loc.classList.toggle('loc--' + k.dataset.loc, k === knop); });
  }));

  // Ervaringen: het lijntje loopt vol en dan komt het volgende citaat; een klik kiest en stopt het wisselen
  const erv = document.querySelector('.erv');
  if (erv) {
    const lijntjes = alle('.erv__tijd button', erv);
    let nu = 0;
    const toon = (i) => {
      erv.classList.remove('erv--' + nu);
      nu = i;
      erv.classList.add('erv--' + nu);
      lijntjes.forEach((l, j) => l.setAttribute('aria-pressed', j === nu));
    };
    erv.querySelector('.erv__tijd').addEventListener('animationend', () => toon((nu + 1) % lijntjes.length));
    lijntjes.forEach((l, i) => l.addEventListener('click', () => { erv.classList.remove('erv--loopt'); toon(i); }));
  }

  // Inspiratie: pijlen
  const rij = document.querySelector('.insp__verhalen');
  alle('.insp__pijlen button').forEach((knop, i) => knop.addEventListener('click', () => rij.scrollBy({ left: (i ? 1 : -1) * rij.clientWidth * 0.6, behavior: gedrag })));
});
