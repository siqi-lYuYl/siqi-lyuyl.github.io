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
  // Above the first linked section (the cover and Hello), nothing is underlined.
  var last = links.honours;
  var firstSection = document.getElementById('research');
  window.addEventListener('scroll', function () {
    var atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    var aboveAll = firstSection && firstSection.getBoundingClientRect().top > window.innerHeight * 0.5;
    if (atBottom || aboveAll) {
      Object.keys(links).forEach(function (k) { links[k].classList.remove('active'); });
    }
    if (atBottom && last) last.classList.add('active');
  }, { passive: true });
})();

// Cover scroll sequence. The picture stays pinned while the page scrolls through
// the tall header, and the scroll position p (0 to 1) drives each step:
//   1. "Siqi" turns over to "Andrew"
//   2. the photo pulls back from the sky to the whole garden
//   3. the person rises from below into place, in front of the name
//   4. the original photo fades in, so the end matches the still picture
(function () {
  var head = document.querySelector('.cover-scroll');
  if (!head) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  head.classList.add('scrolly');
  var sticky = head.querySelector('.cover-sticky');
  var frame = head.querySelector('.cover');
  var plate = head.querySelector('.plate');
  var full = head.querySelector('.full');
  var cut = head.querySelector('.cut');
  var veil = head.querySelector('.cover-veil');
  var hint = head.querySelector('.cover-hint');
  var first = head.querySelector('.first');
  var siqi = head.querySelector('.siqi');
  var andrew = head.querySelector('.andrew');

  var W, H, top, zoom0, wSiqi, wAndrew, range, stickTop;
  var queued = false;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function part(p, a, b) { return clamp((p - a) / (b - a)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function inOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function out(t) { return 1 - Math.pow(1 - t, 3); }

  function measure() {
    W = frame.clientWidth;
    H = frame.clientHeight;
    // Where the photo sits inside the frame (it is cropped to cover the frame).
    var scale = Math.max(W / 1800, H / 2070);
    var iw = 1800 * scale;
    var ih = 2070 * scale;
    var py = parseFloat(getComputedStyle(frame).getPropertyValue('--py')) || 0.42;
    top = (H - ih) * py;
    [plate, full, cut].forEach(function (el) {
      el.style.width = iw + 'px';
      el.style.height = ih + 'px';
      el.style.left = (W - iw) / 2 + 'px';
      el.style.top = top + 'px';
    });
    // Start zoomed in far enough that only the top third (sky and trees) shows.
    zoom0 = Math.min(3, Math.max(1.3, H / (0.34 * ih)));

    first.style.width = '';
    wSiqi = first.offsetWidth;
    wAndrew = andrew.offsetWidth;

    stickTop = parseFloat(getComputedStyle(sticky).top) || 0;
    range = head.offsetHeight - sticky.offsetHeight;
  }

  function render() {
    queued = false;
    var p = range > 0 ? clamp((stickTop - head.getBoundingClientRect().top) / range) : 1;

    // 1. Turn the first name.
    var f = inOut(part(p, 0.04, 0.22));
    siqi.style.transform = 'rotateX(' + (f * 90) + 'deg)';
    andrew.style.transform = 'translateX(-50%) rotateX(' + ((f - 1) * 90) + 'deg)';
    siqi.style.opacity = 1 - 0.7 * f;          // the face turning away dims a little
    andrew.style.opacity = 0.3 + 0.7 * f;
    // Make room for the longer name slightly ahead of the turn.
    first.style.width = lerp(wSiqi, wAndrew, inOut(part(p, 0.03, 0.17))) + 'px';

    // 2. Pull back from the sky to the whole picture.
    var z = inOut(part(p, 0.26, 0.8));
    var s = lerp(zoom0, 1, z);
    var ty = lerp(-top, 0, z);
    var base = 'translate3d(0,' + ty.toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ')';
    plate.style.transform = base;
    full.style.transform = base;

    // 3. Rise into place from below the frame.
    var u = out(part(p, 0.4, 0.86));
    var lift = (1 - u) * H * 0.9;
    cut.style.transform = 'translate3d(0,' + (ty + lift).toFixed(2) + 'px,0) scale(' + s.toFixed(4) + ')';

    // 4. Lighten the sky and swap in the untouched photo at the end.
    veil.style.opacity = 1 - part(p, 0.26, 0.62);
    full.style.opacity = part(p, 0.86, 0.95);
    hint.style.opacity = 1 - part(p, 0, 0.04);
  }

  function queue() {
    if (!queued) { queued = true; requestAnimationFrame(render); }
  }
  function refresh() { measure(); render(); }

  refresh();
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', refresh);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(refresh);
})();

// Hello: type the greeting when it scrolls into view, then bring in the photo,
// then the welcome line and the rest.
(function () {
  var hello = document.querySelector('.hello');
  if (!hello) return;
  var out = hello.querySelector('.typed .out');
  var text = out.textContent;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function finish() {
    hello.classList.add('photo-in');
    setTimeout(function () { hello.classList.add('typed-done'); }, reduce ? 0 : 650);
  }
  if (reduce || !('IntersectionObserver' in window)) { finish(); return; }

  out.textContent = '';
  var watcher = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting) return;
    watcher.disconnect();
    var i = 0;
    setTimeout(function () {
      var timer = setInterval(function () {
        out.textContent = text.slice(0, ++i);
        if (i >= text.length) { clearInterval(timer); setTimeout(finish, 300); }
      }, 85);
    }, 250);
  }, { threshold: 0.4 });
  watcher.observe(hello);
})();
