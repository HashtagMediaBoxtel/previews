/* Ed's Timmerwerken – main.js (zonder afhankelijkheden) */
(function () {
	'use strict';

	var doc = document;

	/* Header-schaduw bij scrollen */
	var header = doc.querySelector('[data-header]');
	if (header) {
		var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
		onScroll();
		window.addEventListener('scroll', onScroll, { passive: true });
	}

	/* Mobiel menu */
	var toggle = doc.querySelector('[data-nav-toggle]');
	var nav = doc.querySelector('[data-nav]');
	if (toggle && nav) {
		var setOpen = function (open) {
			toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
			nav.classList.toggle('is-open', open);
			doc.body.classList.toggle('nav-open', open);
		};
		toggle.addEventListener('click', function () {
			setOpen(toggle.getAttribute('aria-expanded') !== 'true');
		});
		doc.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && nav.classList.contains('is-open')) { setOpen(false); toggle.focus(); }
		});
		window.matchMedia('(min-width: 961px)').addEventListener('change', function (m) { if (m.matches) { setOpen(false); } });
	}

	/* Strook met recent werk */
	var strip = doc.querySelector('[data-strip]');
	if (strip) {
		var prev = doc.querySelector('[data-strip-prev]');
		var next = doc.querySelector('[data-strip-next]');
		var step = function (dir) {
			var item = strip.querySelector('li');
			var w = item ? item.getBoundingClientRect().width + 16 : 300;
			strip.scrollBy({ left: dir * w * Math.max(1, Math.floor(strip.clientWidth / w) - 1), behavior: 'smooth' });
		};
		var update = function () {
			if (!prev || !next) { return; }
			prev.disabled = strip.scrollLeft < 4;
			next.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 4;
		};
		if (prev) { prev.addEventListener('click', function () { step(-1); }); }
		if (next) { next.addEventListener('click', function () { step(1); }); }
		strip.addEventListener('scroll', update, { passive: true });
		strip.addEventListener('keydown', function (e) {
			if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
			if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
		});
		window.addEventListener('resize', update);
		update();
	}

	/* Lightbox */
	var links = Array.prototype.slice.call(doc.querySelectorAll('a[data-lightbox]'));
	if (!links.length) { return; }

	var lb, img, counter, caption, group = [], index = 0, lastFocus = null;
	var icon = function (d) {
		return '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
	};

	function build() {
		lb = doc.createElement('div');
		lb.className = 'lb';
		lb.setAttribute('role', 'dialog');
		lb.setAttribute('aria-modal', 'true');
		lb.setAttribute('aria-label', 'Foto');
		lb.innerHTML =
			'<div class="lb__bar"><span class="lb__count"></span><button type="button" class="lb__btn lb__close" aria-label="Sluiten">' + icon('M6 6l12 12M18 6 6 18') + '</button></div>' +
			'<div class="lb__stage"><button type="button" class="lb__btn lb__prev" aria-label="Vorige foto">' + icon('M15 6l-6 6 6 6') + '</button>' +
			'<img alt="">' +
			'<button type="button" class="lb__btn lb__next" aria-label="Volgende foto">' + icon('M9 6l6 6-6 6') + '</button></div>' +
			'<div class="lb__caption"></div>';
		doc.body.appendChild(lb);
		img = lb.querySelector('img');
		counter = lb.querySelector('.lb__count');
		caption = lb.querySelector('.lb__caption');
		lb.querySelector('.lb__close').addEventListener('click', close);
		lb.querySelector('.lb__prev').addEventListener('click', function () { show(index - 1); });
		lb.querySelector('.lb__next').addEventListener('click', function () { show(index + 1); });
		lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb__stage')) { close(); } });

		var x0 = null;
		lb.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
		lb.addEventListener('touchend', function (e) {
			if (x0 === null) { return; }
			var dx = e.changedTouches[0].clientX - x0;
			if (Math.abs(dx) > 50) { show(index + (dx < 0 ? 1 : -1)); }
			x0 = null;
		});
	}

	function show(i) {
		index = (i + group.length) % group.length;
		var a = group[index];
		var thumb = a.querySelector('img');
		img.src = a.getAttribute('href');
		img.alt = thumb ? thumb.alt : '';
		counter.textContent = (index + 1) + ' / ' + group.length;
		caption.textContent = thumb ? thumb.alt : '';
		// Volgende alvast laden.
		var n = group[(index + 1) % group.length];
		if (n) { (new Image()).src = n.getAttribute('href'); }
	}

	function open(a) {
		if (!lb) { build(); }
		var name = a.getAttribute('data-lightbox');
		group = links.filter(function (l) { return l.getAttribute('data-lightbox') === name; });
		lastFocus = a;
		show(group.indexOf(a));
		lb.classList.add('is-open');
		doc.body.classList.add('lb-open');
		lb.querySelector('.lb__close').focus();
		doc.addEventListener('keydown', onKey);
	}

	function close() {
		lb.classList.remove('is-open');
		doc.body.classList.remove('lb-open');
		doc.removeEventListener('keydown', onKey);
		if (lastFocus) { lastFocus.focus(); }
	}

	function onKey(e) {
		if (e.key === 'Escape') { close(); }
		else if (e.key === 'ArrowRight') { show(index + 1); }
		else if (e.key === 'ArrowLeft') { show(index - 1); }
		else if (e.key === 'Tab') {
			var f = lb.querySelectorAll('button');
			var first = f[0], last = f[f.length - 1];
			if (e.shiftKey && doc.activeElement === first) { e.preventDefault(); last.focus(); }
			else if (!e.shiftKey && doc.activeElement === last) { e.preventDefault(); first.focus(); }
		}
	}

	links.forEach(function (a) {
		a.addEventListener('click', function (e) {
			if (e.metaKey || e.ctrlKey || e.shiftKey) { return; }
			e.preventDefault();
			open(a);
		});
	});
})();
