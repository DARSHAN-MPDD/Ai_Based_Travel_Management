(function () {
  'use strict';

  var INTRO_KEY = 'tmIntroSeen';
  var intro = document.getElementById('tmIntro');
  if (!intro) return;

  var scenes = Array.prototype.slice.call(intro.querySelectorAll('.tm-intro__scene'));
  var brand = document.getElementById('tmIntroBrand');
  var progress = document.getElementById('tmIntroProgress');
  var progressBar = progress ? progress.querySelector('span') : null;
  var reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var timers = [];
  var rafId = null;
  var finished = false;
  var scrollbarComp = 0;

  function lockScroll() {
    scrollbarComp = window.innerWidth - document.documentElement.clientWidth;
    if (scrollbarComp > 0) document.body.style.paddingRight = scrollbarComp + 'px';
    document.body.classList.add('tm-intro-active');
  }

  function unlockScroll() {
    document.body.classList.remove('tm-intro-active');
    if (scrollbarComp > 0) {
      document.body.style.paddingRight = '';
      scrollbarComp = 0;
    }
  }

  function after(ms, fn) {
    timers.push(setTimeout(fn, ms));
  }

  function markSeen() {
    try { sessionStorage.setItem(INTRO_KEY, '1'); } catch (e) {}
  }

  function removeIntro() {
    if (intro.parentNode) intro.parentNode.removeChild(intro);
  }

  function finish() {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    timers = [];
    if (rafId) cancelAnimationFrame(rafId);
    intro.classList.add('is-leaving');
    unlockScroll();
    markSeen();
    after(1900, removeIntro);
  }

  function setScene(index) {
    scenes.forEach(function (scene, i) {
      var active = i === index;
      scene.classList.toggle('is-active', active);
      scene.classList.toggle('is-kenburns-solo', active && scenes.length === 1);
    });
  }

  function startProgress(total) {
    var start = Date.now();
    function tick() {
      if (finished) return;
      var pct = Math.min(100, ((Date.now() - start) / total) * 100);
      if (progressBar) progressBar.style.width = pct + '%';
      if (pct < 100) rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
  }

  function run() {
    try {
      if (sessionStorage.getItem(INTRO_KEY) === '1') {
        removeIntro();
        return;
      }
    } catch (e) {}

    lockScroll();
    intro.classList.add('is-playing');

    if (reduced) {
      setScene(0);
      if (brand) brand.classList.add('is-visible');
      after(2600, finish);
      return;
    }

    setScene(0);
    after(2800, function () {
      if (brand) brand.classList.add('is-visible');
    });

    var total = 7600;
    startProgress(total);
    after(total, finish);
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' || event.key === 'Esc') finish();
  });

  run();
})();