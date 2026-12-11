/* Akl Mama motion layer. Transform + opacity only. Respects prefers-reduced-motion. */
(function () {
  var R = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  var hd = document.querySelector('.hd');
  var catsEl = document.getElementById('cats');
  var secEl = document.getElementById('sections');
  var navEl = document.querySelector('.bnav');
  var badge = document.getElementById('badge');
  var nbadge = document.getElementById('nbadge');
  var cartIcon = document.getElementById('openCart');

  /* ---------- reveal on enter ---------- */
  var io = null;
  function makeIO() {
    if (io || R) return;
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('m-in');
        io.unobserve(e.target);
        var add = e.target.querySelector ? e.target.querySelector('.add') : null;
        if (add) pulse(add);
      });
    }, { rootMargin: '0px 0px 12% 0px', threshold: 0.01 });
  }
  function reveal(el, delay) {
    if (!el || R || el.getAttribute('data-m')) return;
    el.setAttribute('data-m', '1');
    el.style.setProperty('--d', delay + 'ms');
    el.classList.add('m-reveal');
    makeIO();
    io.observe(el);
  }
  function pulse(btn) {
    if (R || !btn || btn.classList.contains('m-pulsed')) return;
    btn.classList.add('m-pulsed', 'm-pulse');
    setTimeout(function () { btn.classList.remove('m-pulse'); }, 6200);
  }
  function scan() {
    if (R) return;
    var cats = catsEl ? catsEl.querySelectorAll('.cat') : [];
    Array.prototype.forEach.call(cats, function (c, i) {
      reveal(c, Math.min(i, 7) * 55);
    });
    var blocks = secEl ? secEl.querySelectorAll('.block') : [];
    Array.prototype.forEach.call(blocks, function (b) {
      var lbl = b.querySelector('.blabel');
      if (lbl) reveal(lbl, 0);
      Array.prototype.forEach.call(b.querySelectorAll('.card'), function (c, i) {
        reveal(c, Math.min(i, 6) * 55);
      });
    });
  }

  /* ---------- header shrink ---------- */
  var shrunk = null;
  function headerTick() {
    if (!hd) return;
    var on = window.scrollY > 18;
    if (on === shrunk) return;
    shrunk = on;
    hd.classList.toggle('m-shrink', on);
  }

  /* ---------- scroll-linked category circles ---------- */
  var catItems = [];
  function cacheCats() {
    catItems = catsEl ? Array.prototype.slice.call(catsEl.querySelectorAll('.cat')) : [];
  }
  function catsTick() {
    if (R || !catsEl || !catItems.length) return;
    var strip = catsEl.getBoundingClientRect();
    if (strip.bottom < -40 || strip.top > window.innerHeight + 40) return;
    var mid = window.innerWidth / 2;
    var span = window.innerWidth * 0.62;
    for (var i = 0; i < catItems.length; i++) {
      var el = catItems[i];
      var r = el.getBoundingClientRect();
      if (r.right < -60 || r.left > window.innerWidth + 60) continue;
      var d = Math.abs(r.left + r.width / 2 - mid);
      var t = 1 - Math.min(d / span, 1);          /* 1 at centre, 0 at the edge */
      var y = (1 - t) * -6;
      var s = 0.955 + 0.045 * t;
      el.style.transform = 'translate3d(0,' + y.toFixed(2) + 'px,0) scale(' + s.toFixed(3) + ')';
    }
  }

  /* ---------- one rAF scroll loop ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      headerTick();
      catsTick();
    });
  }

  /* ---------- fly to cart ---------- */
  function popBadge() {
    [badge, nbadge].forEach(function (b) {
      if (!b || R) return;
      b.classList.remove('m-pop');
      void b.offsetWidth;
      b.classList.add('m-pop');
    });
  }
  function flyToCart(btn) {
    if (R) return;
    var target = cartIcon || (navEl && navEl.querySelector('.iw'));
    if (!target || !btn) return;
    var from = btn.getBoundingClientRect();
    var to = target.getBoundingClientRect();
    if (!from.width || !to.width) return;
    var size = 44;
    var card = btn.closest('.card');
    var img = card && card.querySelector('.img img');
    var ghost = document.createElement('div');
    ghost.className = 'm-fly';
    ghost.style.width = size + 'px';
    ghost.style.height = size + 'px';
    ghost.style.left = (from.left + from.width / 2 - size / 2) + 'px';
    ghost.style.top = (from.top + from.height / 2 - size / 2) + 'px';
    if (img && img.currentSrc) {
      var i2 = document.createElement('img');
      i2.src = img.currentSrc;
      i2.alt = '';
      ghost.appendChild(i2);
    }
    document.body.appendChild(ghost);
    var dx = (to.left + to.width / 2) - (from.left + from.width / 2);
    var dy = (to.top + to.height / 2) - (from.top + from.height / 2);
    var anim = ghost.animate([
      { transform: 'translate3d(0,0,0) scale(1)', opacity: 1 },
      { transform: 'translate3d(' + (dx * 0.55) + 'px,' + (dy * 0.45 - 56) + 'px,0) scale(.78)', opacity: 1, offset: 0.55 },
      { transform: 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(.26)', opacity: 0.15 }
    ], { duration: 720, easing: 'cubic-bezier(.32,.72,.28,1)', fill: 'forwards' });
    function done() {
      if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
      popBadge();
    }
    anim.onfinish = done;
    setTimeout(done, 900);
  }

  /* ---------- bottom nav sliding pill ---------- */
  var pill = null, navItems = [];
  function buildPill() {
    if (R || !navEl) return;
    navItems = Array.prototype.slice.call(navEl.children).filter(function (n) {
      return n.tagName === 'A' || n.tagName === 'BUTTON';
    });
    if (!navItems.length) return;
    if (!pill) {
      pill = document.createElement('span');
      pill.className = 'm-pill';
      navEl.insertBefore(pill, navEl.firstChild);
      navEl.classList.add('m-haspill');
    }
    movePill(navEl.querySelector('.on') || navItems[0], false);
  }
  function movePill(item, animate) {
    if (!pill || !item || !navEl) return;
    var iw = item.querySelector('.iw');
    if (!iw) return;
    var a = iw.getBoundingClientRect();
    var b = navEl.getBoundingClientRect();
    if (!a.width) return;
    if (!animate) pill.style.transition = 'none';
    pill.style.transform = 'translate3d(' + (a.left - b.left + (a.width - 46) / 2) + 'px,0,0)';
    if (!animate) { void pill.offsetWidth; pill.style.transition = ''; }
  }
  function tapNav(item) {
    if (!navEl || !item) return;
    navItems.forEach(function (n) { n.classList.toggle('on', n === item); });
    item.classList.remove('m-tapped');
    void item.offsetWidth;
    item.classList.add('m-tapped');
    movePill(item, true);
  }

  /* ---------- wire up ---------- */
  if (!R) root.classList.add('m-ready');

  function init() {
    cacheCats();
    scan();
    if (navEl) {
      buildPill();
      navEl.addEventListener('click', function (e) {
        var item = e.target.closest('a,button');
        if (!item || item.parentNode !== navEl) return;
        tapNav(item);
      });
    }
    var ov = document.getElementById('ov');
    if (ov) ov.addEventListener('click', function () {
      var home = navEl && navEl.firstElementChild && navEl.querySelector('a[href="index.html"]');
      if (home) { navItems.forEach(function (n) { n.classList.toggle('on', n === home); }); movePill(home, true); }
    });
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.add');
      if (b) { b.classList.remove('m-pulse'); flyToCart(b); return; }
      var c = e.target.closest && e.target.closest('.cat');
      if (c) {
        c.classList.remove('m-tap');
        void c.offsetWidth;
        c.classList.add('m-tap');
      }
    }, true);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', function () {
      cacheCats();
      var on = navEl && navEl.querySelector('.on');
      movePill(on, false);
      onScroll();
    });
    window.addEventListener('orientationchange', function () {
      setTimeout(function () { cacheCats(); movePill(navEl && navEl.querySelector('.on'), false); }, 250);
    });
    headerTick();
    catsTick();
    /* the menu arrives from Supabase after load: watch for re-renders */
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () {
        cacheCats();
        scan();
        var on = navEl && navEl.querySelector('.on');
        movePill(on, false);
      });
      if (catsEl) mo.observe(catsEl, { childList: true });
      if (secEl) mo.observe(secEl, { childList: true });
    }
    /* safety net: never leave content hidden */
    setTimeout(function () {
      var hidden = document.querySelectorAll('.m-reveal:not(.m-in)');
      Array.prototype.forEach.call(hidden, function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight * 1.2 && r.bottom > -100) el.classList.add('m-in');
      });
    }, 2200);
  }

  window.MOTION = { scan: function () { cacheCats(); scan(); }, reduced: R };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
