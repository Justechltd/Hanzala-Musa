/* Mobile menu */
(function () {
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('nav');
  if (!btn || !nav) return;
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
  });
})();

/* Phones: hide the sticky button while the hero's own buttons are on screen */
(function () {
  var c = document.querySelector('.arena .ctas');
  if (!c || !('IntersectionObserver' in window)) return;
  new IntersectionObserver(function (e) { document.body.classList.toggle('hero-cta-in', e[0].isIntersecting); }, { rootMargin: '0px 0px 0px 0px', threshold: 0.2 }).observe(c);
})();
