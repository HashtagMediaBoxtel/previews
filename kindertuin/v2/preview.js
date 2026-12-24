// Kindertuin preview: header-interactie (uit het ontwerp) en scroll-overgang hero -> opvangsoorten.
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // --- Mega-menu (desktop): zelfde klassen als Header-v1 renderVals()
  const volgorde = ['kdv', 'pov', 'bso'];
  let open = 'dicht';
  function zetMega(k) {
    if (k === open) return;
    const vorige = open === 'dicht' || k === 'dicht' ? null : open;
    const richting = vorige && volgorde.indexOf(k) > volgorde.indexOf(vorige) ? 'rechts' : 'links';
    volgorde.forEach((n) => {
      const el = $('#mega-' + n);
      if (!el) return;
      el.className = 'kt-mega' + (k === n ? ' kt-mega--open' + (vorige ? ' kt-mega--in-' + richting : '') : vorige === n ? ' kt-mega--uit-' + (richting === 'rechts' ? 'links' : 'rechts') : '');
      const knop = $('[aria-controls="mega-' + n + '"]');
      if (knop) knop.setAttribute('aria-expanded', String(k === n));
    });
    open = k;
  }
  const acties = {
    openKdv: () => zetMega('kdv'), openPov: () => zetMega('pov'), openBso: () => zetMega('bso'),
    toggleKdv: () => zetMega(open === 'kdv' ? 'dicht' : 'kdv'), togglePov: () => zetMega(open === 'pov' ? 'dicht' : 'pov'), toggleBso: () => zetMega(open === 'bso' ? 'dicht' : 'bso'),
    sluit: () => zetMega('dicht'),
    wisselTaal: (knop) => { const m = $('.kt-taal__menu'); const aan = m.classList.toggle('kt-taal__menu--open'); knop.setAttribute('aria-expanded', String(aan)); },
    wisselMobiel: (knop) => { const aan = $('#mobiel-menu').classList.toggle('kt-mobiel--open'); knop.setAttribute('aria-expanded', String(aan)); knop.setAttribute('aria-label', aan ? 'Menu sluiten' : 'Menu openen'); },
  };
  ['Kdv', 'Pov', 'Bso'].forEach((n) => {
    acties['sub' + n] = (knop) => {
      $$('.kt-mobiel__sub').forEach((s) => { const aan = s.id === 'mobiel-' + n.toLowerCase() && !s.classList.contains('kt-mobiel__sub--open'); s.classList.toggle('kt-mobiel__sub--open', aan); const b = $('[aria-controls="' + s.id + '"]'); if (b) b.setAttribute('aria-expanded', String(aan)); });
    };
  });
  // Reviews-carrousel (loop): zelfde klassen als Reviews-v1 renderVals(); zes dia's = drie reviews dubbel
  const dias = $$('.kt-review'), stippen = $$('.kt-reviews__stip');
  const posities = ['0', 'p1', 'p2', 'p3', 'm2', 'm1'];
  let dia = Math.max(0, dias.findIndex((d) => d.classList.contains('kt-review--actief')));
  function zetDia(j) {
    const m = dias.length, n = stippen.length;
    dia = (j + m) % m;
    dias.forEach((d, k) => {
      const p = posities[(k - dia + m) % m];
      d.className = 'kt-review kt-review--' + p + (p === '0' ? ' kt-review--actief' : '');
      d.setAttribute('aria-hidden', String(p !== '0'));
    });
    stippen.forEach((s, k) => { s.classList.toggle('kt-reviews__stip--actief', k === dia % n); s.setAttribute('aria-current', String(k === dia % n)); });
  }
  acties.vorige = () => zetDia(dia - 1);
  acties.volgende = () => zetDia(dia + 1);
  stippen.forEach((s, k) => { acties['ga' + k] = () => zetDia(k + (dia >= stippen.length ? stippen.length : 0)); });
  // Zoekopdracht of plaats klaarzetten voor Vind een locatie. In het thema een gewoon formulier of link naar /locaties/
  const onthoud = (zoek, soort = []) => { try { sessionStorage.setItem('kt-zoek', JSON.stringify({ zoek, soort, tijd: Date.now() })); } catch (fout) {} };
  acties.plaats = (link) => onthoud(link.dataset.plaats);
  const zoeker = $('.kt-zoeker');
  if (zoeker) zoeker.addEventListener('submit', (e) => {
    e.preventDefault();
    const lijst = $('select', zoeker);
    const soort = lijst.offsetWidth ? [lijst.value].filter(Boolean) : $$('input[type=checkbox]:checked', zoeker).map((i) => i.value);
    onthoud($('.kt-zoeker__invoer').value, soort);
    location.href = 'vind-een-locatie/';
  });
  ['click', 'mouseenter', 'mouseleave'].forEach((ev) => $$('[data-dc-' + ev + ']').forEach((el) => el.addEventListener(ev, () => acties[el.getAttribute('data-dc-' + ev)](el))));
  $$('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));

  // Menu loopt mee zodra de servicebalk (32px, alleen boven 1100px breed) uit beeld is: zelfde als Header-v1
  const header = $('.kt-header');
  const meet = () => header.classList.toggle('kt-header--vast', scrollY > (innerWidth > 1100 ? 32 : 0));
  addEventListener('scroll', meet, { passive: true });
  addEventListener('resize', meet);
  meet();

  // --- Scroll-overgang: gras-parallax + cards groeien uit het gras
  if (!$('.kt-hero:not(.kt-lockop)') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.documentElement.classList.add('kt-scroll');
  const hero = $('.kt-hero'), foto = $('.kt-hero__beeld > img'), gras = $('.kt-hero__gras');
  let gepland = false;
  function teken() {
    gepland = false;
    const y = Math.min(window.scrollY, hero.offsetHeight);
    foto.style.translate = '0 ' + (y * 0.35).toFixed(1) + 'px';   // foto blijft achter
    foto.style.scale = String(1 + y / hero.offsetHeight * 0.08);   // en zoomt licht in: je loopt de tuin in
    gras.style.translate = '0 ' + (-y * 0.18).toFixed(1) + 'px';   // gras komt sneller omhoog
    gras.style.setProperty('--op', (y * 0.18).toFixed(1) + 'px');  // lucht vult precies het gat tot de hero-onderrand
    document.documentElement.style.setProperty('--sectie-op', (-y * 0.18).toFixed(1) + 'px'); // volgende secties schuiven mee met het gras
  }
  addEventListener('scroll', () => { if (!gepland) { gepland = true; requestAnimationFrame(teken); } }, { passive: true });
  teken();
  const io = new IntersectionObserver((items) => items.forEach((i) => { if (i.isIntersecting) { i.target.classList.add('kt-groei'); io.unobserve(i.target); } }), { rootMargin: '0px 0px -12% 0px' });
  // opvangkaarten: starten zodra de bovenrand van de lijst in beeld komt, niet pas als de (verschoven) kaart zelf binnen is
  const kaarten = $$('.kt-opvang__lijst > li');
  kaarten.forEach((li, n) => li.style.setProperty('--n', n));
  const lijst = $('.kt-opvang__lijst');
  if (lijst) new IntersectionObserver((items, o) => { if (items[0].isIntersecting) { kaarten.forEach((li) => li.classList.add('kt-groei')); o.disconnect(); } }).observe(lijst);
  $$('.kt-waarom__punten li').forEach((li, n) => { li.style.setProperty('--n', n); io.observe(li); });
  // play-knop ploept tegelijk met de bloem (een geschaalde knop van 0 px wordt zelf te laat 'gezien')
  const bloem = $('.kt-waarom__bloem'), play = $('.kt-waarom__play');
  if (bloem) new IntersectionObserver((items, o) => { if (items[0].isIntersecting) { bloem.classList.add('kt-groei'); if (play) play.classList.add('kt-groei'); o.disconnect(); } }, { rootMargin: '0px 0px -12% 0px' }).observe(bloem);
})();
