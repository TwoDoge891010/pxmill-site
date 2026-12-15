(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bar = document.getElementById('bar');
  var prog = document.querySelector('.prog i');
  var nav = document.getElementById('nav');
  var rail = document.getElementById('rail');
  var pagerNo = document.getElementById('pagerNo');
  var barNo = document.getElementById('barNo');
  var prevBtn = document.getElementById('prev');
  var nextBtn = document.getElementById('next');
  var tpModal = document.getElementById('tpModal');

  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var current = 0;
  var total = slides.length;
  var target = 0;
  var lockUntil = 0;

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  /* ---------------- 右侧导轨 ---------------- */
  var railBtns = [];
  if (rail) {
    slides.forEach(function (slide, i) {
      var label = slide.getAttribute('data-label') || String(i + 1);
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', '前往第 ' + (i + 1) + ' 页：' + label);
      b.innerHTML = '<span>' + pad(i + 1) + ' · ' + label + '</span><i></i>';
      b.addEventListener('click', function () { goTo(i); });
      rail.appendChild(b);
      railBtns.push(b);
    });
  }

  function goTo(i) {
    if (!total) return;
    var idx = Math.max(0, Math.min(total - 1, i));
    target = idx;
    setCurrent(idx);
    lockUntil = Date.now() + 900;
    slides[idx].scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  }

  function setCurrent(i) {
    if (i === current && railBtns[i] && railBtns[i].classList.contains('on')) return;
    current = i;
    railBtns.forEach(function (b, k) { b.classList.toggle('on', k === i); });
    var txt = pad(i + 1) + ' / ' + pad(total);
    if (pagerNo) pagerNo.textContent = txt;
    if (barNo) barNo.textContent = txt;
  }

  /* ---------------- 深链直达（如 deck.html#biz2） ---------------- */
  function jumpHash() {
    if (!location.hash) return;
    var id = location.hash.slice(1);
    for (var i = 0; i < total; i++) {
      if (slides[i].id !== id) continue;
      var html = document.documentElement;
      var prev = html.style.scrollBehavior;
      html.style.scrollBehavior = 'auto';
      window.scrollTo(0, slides[i].offsetTop);
      html.style.scrollBehavior = prev;
      setCurrent(i);
      lockUntil = Date.now() + 900;
      break;
    }
  }
  if (location.hash) {
    window.setTimeout(jumpHash, 0);
    window.addEventListener('load', jumpHash);
  }

  if (prevBtn) prevBtn.addEventListener('click', function () { goTo(current - 1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { goTo(current + 1); });

  /* ---------------- 顶栏 / 进度 / 高亮 ---------------- */
  var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll('a')) : [];

  function navTargetFor(el) {
    var key = el && el.getAttribute('data-nav');
    return key ? key : null;
  }

  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    if (bar) bar.classList.toggle('solid', y > 8);

    if (prog) {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      prog.style.width = (max > 0 ? Math.min(1, y / max) * 100 : 0) + '%';
    }

    var line = y + (bar ? bar.offsetHeight : 58) + (window.innerHeight * 0.34);
    if (Date.now() < lockUntil) return;

    var idx = 0;
    for (var i = 0; i < total; i++) {
      if (slides[i].offsetTop <= line) idx = i;
    }
    setCurrent(idx);

    var target = navTargetFor(slides[idx]);
    navLinks.forEach(function (a) {
      a.classList.toggle('on', a.getAttribute('data-nav') === target);
    });
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () { onScroll(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  onScroll();

  /* ---------------- 键盘翻页 ---------------- */
  document.addEventListener('keydown', function (e) {
    if (tpModal && !tpModal.hidden) return;
    var tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === 'ArrowRight' || e.key === ' ') {
      e.preventDefault(); goTo(current + 1);
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp' || e.key === 'ArrowLeft') {
      e.preventDefault(); goTo(current - 1);
    } else if (e.key === 'Home') {
      e.preventDefault(); goTo(0);
    } else if (e.key === 'End') {
      e.preventDefault(); goTo(total - 1);
    }
  });

  /* ---------------- 出场 ---------------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (reduced || !('IntersectionObserver' in window)) {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.06 });
    revealEls.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- 悬停播放现场视频 ---------------- */
  Array.prototype.forEach.call(document.querySelectorAll('[data-video]'), function (card) {
    var src = card.getAttribute('data-video');
    if (!src) return;

    var video = null;
    var failed = false;

    function ensure() {
      if (video || failed) return video;
      video = document.createElement('video');
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('muted', '');
      video.preload = 'none';
      video.setAttribute('aria-hidden', 'true');
      video.src = src;
      video.addEventListener('error', function () { failed = true; card.classList.remove('playing'); });
      card.appendChild(video);
      return video;
    }

    function play() {
      var v = ensure();
      if (!v) return;
      var p = v.play();
      if (p && typeof p.then === 'function') {
        p.then(function () { card.classList.add('playing'); })
         .catch(function () { card.classList.remove('playing'); });
      } else {
        card.classList.add('playing');
      }
    }

    function pause() {
      if (!video) return;
      video.pause();
      card.classList.remove('playing');
    }

    card.addEventListener('pointerenter', play);
    card.addEventListener('pointerleave', pause);
    card.addEventListener('click', function () {
      if (card.classList.contains('playing')) pause(); else play();
    });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) pause();
    });
  });

  /* ---------------- 团队完整简介弹层 ---------------- */
  if (tpModal) {
    var mImg = document.getElementById('tpModalImg');
    var mIdx = document.getElementById('tpModalIdx');
    var mRole = document.getElementById('tpModalRole');
    var mName = document.getElementById('tpModalName');
    var mBody = document.getElementById('tpModalBody');
    var mClose = tpModal.querySelector('.tp-modal-x');
    var lastCard = null;

    function openTp(card) {
      lastCard = card;
      var name = card.getAttribute('data-name') || '';
      mImg.src = card.getAttribute('data-img') || '';
      mImg.alt = name;
      mIdx.textContent = card.getAttribute('data-index') || '';
      mRole.textContent = card.getAttribute('data-role') || '';
      mName.textContent = name;
      var full = card.querySelector('.tp-full');
      mBody.innerHTML = full ? full.innerHTML : '';
      tpModal.hidden = false;
      document.documentElement.classList.add('tp-open');
      window.requestAnimationFrame(function () { tpModal.classList.add('in'); });
      if (mClose) mClose.focus();
    }

    function closeTp() {
      tpModal.classList.remove('in');
      document.documentElement.classList.remove('tp-open');
      window.setTimeout(function () { tpModal.hidden = true; }, reduced ? 0 : 240);
      if (lastCard) lastCard.focus();
    }

    Array.prototype.forEach.call(document.querySelectorAll('.tp'), function (card) {
      if (!card.querySelector('.tp-full')) return;
      card.addEventListener('click', function () { openTp(card); });
      card.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTp(card); }
      });
    });

    tpModal.addEventListener('click', function (e) {
      if (e.target === tpModal || e.target.hasAttribute('data-close')) closeTp();
    });

    document.addEventListener('keydown', function (e) {
      if (tpModal.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); closeTp(); }
    });
  }
})();
