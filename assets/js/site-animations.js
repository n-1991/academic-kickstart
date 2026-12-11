/*
 * Homepage animations for nehadeopa.com
 *
 *  1. A slow, quiet pattern of flowing contour lines behind the Biography section.
 *  2. Sections and papers fade in gently as the visitor scrolls to them.
 *
 * Both are skipped for visitors whose device is set to "reduce motion".
 * To switch everything off, remove "site-animations" from `plugins_js` in
 * config/_default/params.toml. The matching styles are in assets/scss/custom.scss.
 */
(function () {
  'use strict';

  // ---- Settings you can tweak -------------------------------------------
  var PATTERN_SECTION = '#about'; // which homepage section gets the moving pattern
  var LINE_COUNT = 22;            // number of contour lines
  var SPEED = 1;                  // 0.5 = half speed, 2 = double speed
  // -----------------------------------------------------------------------

  var reduceMotion = window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Flowing contour lines ------------------------------------------- */
  function initPattern() {
    var section = document.querySelector(PATTERN_SECTION);
    if (!section || !section.classList.contains('home-section')) return;

    var canvas = document.createElement('canvas');
    canvas.className = 'bg-pattern';
    canvas.setAttribute('aria-hidden', 'true');
    section.classList.add('has-bg-pattern');
    section.insertBefore(canvas, section.firstChild);

    var ctx = canvas.getContext('2d');
    if (!ctx) return;

    var width = 0, height = 0, dpr = 1;
    var colour = '90, 200, 165';
    var visible = true, running = false, lastFrame = 0, clock = 0;

    function readColour() {
      // The line colour comes from the stylesheet (it differs in day and night mode).
      var m = /(\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(getComputedStyle(canvas).color);
      if (m) colour = m[1] + ', ' + m[2] + ', ' + m[3];
    }

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = section.clientWidth;
      height = section.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      readColour();
      draw();
    }

    // A smooth surface; each line traces it at a different height, so
    // neighbouring lines move together like contours on a map.
    function surface(x, y, t) {
      return Math.sin(x * 0.0042 + y * 0.011 + t * 0.9) * 0.55 +
             Math.sin(x * 0.0091 - y * 0.007 - t * 0.6 + 1.7) * 0.30 +
             Math.sin(x * 0.0017 + y * 0.004 + t * 0.35 + 4.1) * 0.75;
    }

    function draw() {
      if (!width || !height) return;
      ctx.clearRect(0, 0, width, height);
      var gap = height / (LINE_COUNT - 3);
      var amplitude = Math.max(26, gap * 1.5);
      var step = width > 900 ? 14 : 10;
      ctx.lineWidth = 1;
      for (var i = 0; i < LINE_COUNT; i++) {
        var base = (i - 1) * gap;
        ctx.beginPath();
        for (var x = -step; x <= width + step; x += step) {
          var y = base + surface(x, base, clock) * amplitude;
          if (x === -step) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = 'rgba(' + colour + ', ' + (i % 4 === 0 ? 0.34 : 0.17) + ')';
        ctx.stroke();
      }
    }

    function frame(now) {
      if (!running) return;
      if (now - lastFrame >= 33) { // about 30 frames a second is plenty
        var elapsed = lastFrame ? Math.min(now - lastFrame, 100) : 33;
        clock += elapsed * 0.00022 * SPEED;
        lastFrame = now;
        draw();
      }
      window.requestAnimationFrame(frame);
    }

    function update() {
      var shouldRun = visible && !document.hidden && !reduceMotion;
      if (shouldRun && !running) {
        running = true; lastFrame = 0;
        window.requestAnimationFrame(frame);
      } else if (!shouldRun) {
        running = false;
      }
    }

    var resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(resize, 150);
    });
    window.addEventListener('load', resize); // section height settles once images load
    document.addEventListener('visibilitychange', update);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        update();
      }).observe(section);
    }
    // Pick up the new line colour when the visitor toggles day/night mode.
    if ('MutationObserver' in window) {
      new MutationObserver(function () { readColour(); draw(); })
        .observe(document.body, { attributes: true, attributeFilter: ['class'] });
    }

    resize();
    update();
  }

  /* 2. Fade in on scroll ------------------------------------------------ */
  function initReveal() {
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    var items = document.querySelectorAll(
      '.home-section .section-heading, .home-section .stream-item, #contact .col-lg-8');
    if (!items.length) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });

    Array.prototype.forEach.call(items, function (el) {
      // Papers in the same list appear one after another.
      var index = Array.prototype.indexOf.call(el.parentNode.children, el);
      el.style.transitionDelay = Math.min(index, 5) * 70 + 'ms';
      el.classList.add('reveal');
      observer.observe(el);
    });
  }

  function init() {
    if (!document.querySelector('.js-widget-page')) return; // homepage only
    initPattern();
    initReveal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
