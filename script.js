(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var nav = document.querySelector('nav.site');

  // Without IntersectionObserver, just show everything.
  if (!('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
    return;
  }

  // Fade elements in as they scroll into view. Elements that arrive together
  // are staggered slightly so they settle one after another.
  var revealer = new IntersectionObserver(function (entries) {
    var visible = entries.filter(function (e) { return e.isIntersecting; });
    visible.forEach(function (entry, i) {
      var el = entry.target;
      if (!el.style.getPropertyValue('--d')) {
        el.style.setProperty('--d', Math.min(i * 80, 400) + 'ms');
      }
      el.classList.add('in');
      revealer.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.1 });

  items.forEach(function (el) { revealer.observe(el); });

  // Hairline under the nav once the page has scrolled.
  function onScroll() {
    nav.classList.toggle('scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Underline the nav link for the section in the middle of the screen.
  var links = {};
  document.querySelectorAll('nav.site ul a').forEach(function (a) {
    links[a.getAttribute('href').slice(1)] = a;
  });

  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      var link = links[entry.target.id];
      if (!link) return;
      if (entry.isIntersecting) {
        Object.keys(links).forEach(function (k) { links[k].classList.remove('active'); });
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });

  document.querySelectorAll('main section[id]').forEach(function (s) { spy.observe(s); });

  // The last section is short, so mark it once the page reaches the bottom.
  var last = links.honours;
  window.addEventListener('scroll', function () {
    var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    if (atBottom && last) {
      Object.keys(links).forEach(function (k) { links[k].classList.remove('active'); });
      last.classList.add('active');
    }
  }, { passive: true });
})();
