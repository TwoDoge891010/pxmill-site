(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement;
  root.classList.add('fx-ready');
  window.addEventListener('error', function () { root.classList.remove('fx-ready'); }, { once: true });

  /* ---------------- 封面粒子场 ---------------- */
  var canvas = document.getElementById('fx');
  if (canvas && canvas.getContext) {
    (function () {
      var ctx = canvas.getContext('2d');
      var w = 0, h = 0, dpr = 1;
      var pts = [];
      var mouse = { x: -9999, y: -9999 };
      var running = false;
      var raf = 0;

      function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        w = canvas.clientWidth;
        h = canvas.clientHeight;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        build();
      }

      function build() {
        var n = Math.round(Math.min(72, Math.max(28, (w * h) / 18000)));
        pts = [];
        for (var i = 0; i < n; i++) {
          pts.push({
            x: Math.random() * w,
            y: Math.random() * h,
            vx: (Math.random() - 0.5) * 0.22,
            vy: (Math.random() - 0.5) * 0.22,
            r: Math.random() * 1.4 + 0.5
          });
        }
      }

      function frame() {
        ctx.clearRect(0, 0, w, h);
        var link = 132;
        for (var i = 0; i < pts.length; i++) {
          var p = pts[i];
          p.x += p.vx;
          p.y += p.vy;
          if (p.x < -20) p.x = w + 20;
          if (p.x > w + 20) p.x = -20;
          if (p.y < -20) p.y = h + 20;
          if (p.y > h + 20) p.y = -20;

          var dx = p.x - mouse.x, dy = p.y - mouse.y;
          var d2 = dx * dx + dy * dy;
          if (d2 < 16000 && d2 > 0.01) {
            var d = Math.sqrt(d2);
            p.x += (dx / d) * (1 - d / 126) * 1.5;
            p.y += (dy / d) * (1 - d / 126) * 1.5;
          }

          for (var j = i + 1; j < pts.length; j++) {
            var q = pts[j];
            var lx = p.x - q.x, ly = p.y - q.y;
            var ld = lx * lx + ly * ly;
            if (ld < link * link) {
              var a = (1 - Math.sqrt(ld) / link) * 0.16;
              ctx.strokeStyle = 'rgba(69,212,240,' + a.toFixed(3) + ')';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
              ctx.lineTo(q.x, q.y);
              ctx.stroke();
            }
          }

          ctx.fillStyle = 'rgba(150,235,250,.55)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }
        raf = window.requestAnimationFrame(frame);
      }

      function start() {
        if (running || reduced) return;
        running = true;
        raf = window.requestAnimationFrame(frame);
      }

      function stop() {
        running = false;
        window.cancelAnimationFrame(raf);
      }

      var cover = canvas.parentNode;
      cover.addEventListener('pointermove', function (e) {
        var r = canvas.getBoundingClientRect();
        mouse.x = e.clientX - r.left;
        mouse.y = e.clientY - r.top;
      }, { passive: true });
      cover.addEventListener('pointerleave', function () {
        mouse.x = -9999; mouse.y = -9999;
      });

      resize();
      if (reduced) {
        frame0();
      } else {
        start();
      }

      function frame0() {
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = 'rgba(150,235,250,.42)';
        pts.forEach(function (p) {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) start(); else stop();
          });
        }, { threshold: 0 }).observe(canvas);
      }
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) stop(); else start();
      });

      var t;
      window.addEventListener('resize', function () {
        clearTimeout(t);
        t = setTimeout(resize, 180);
      });
    })();
  }

  /* ---------------- 封面图片 3D 倾斜 ---------------- */
  var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  var grid = document.querySelector('.cover-grid');
  if (grid && fine && !reduced) {
    grid.classList.add('tilt');
    grid.addEventListener('pointermove', function (e) {
      var r = grid.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width - 0.5;
      var py = (e.clientY - r.top) / r.height - 0.5;
      grid.style.transform = 'rotateY(' + (px * 3.4).toFixed(2) + 'deg) rotateX(' + (-py * 3.4).toFixed(2) + 'deg)';
    }, { passive: true });
    grid.addEventListener('pointerleave', function () {
      grid.style.transform = 'rotateY(0deg) rotateX(0deg)';
    });
  }

  /* ---------------- 分块入场 ---------------- */
  var els = Array.prototype.slice.call(document.querySelectorAll(
    '.cover-copy > *, .s-head, .shots, .cards, .biz-grid, .clients, .team, .ogs, .formats, .flow, .media-split, .end-card, .chapter-head, .bkeys, .s-kpi'
  ));

  if (reduced || !('IntersectionObserver' in window)) {
    els.forEach(function (el) { el.classList.add('fx-in'); });
  } else {
    els.forEach(function (el) {
      el.classList.add('fx-el');
      var i = el.parentNode ? Array.prototype.indexOf.call(el.parentNode.children, el) : 0;
      el.style.transitionDelay = Math.min(i * 55, 275) + 'ms';
    });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('fx-in');
        io.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- 标题字符解码 ---------------- */
  var GLYPHS = '0123456789ABCDEF<>/\\[]{}—+=';
  var heads = Array.prototype.slice.call(document.querySelectorAll('.slide h2'));

  function decode(el) {
    var finalText = el.textContent;
    var len = finalText.length;
    if (!len || reduced) return;
    var frame = 0;
    var total = 18;
    var timer = window.setInterval(function () {
      frame++;
      var done = Math.floor((frame / total) * len);
      var out = '';
      for (var i = 0; i < len; i++) {
        var ch = finalText.charAt(i);
        if (i < done || ch === ' ' || ch === '\n' || ch === '　') {
          out += ch;
        } else {
          out += GLYPHS.charAt(Math.floor(Math.random() * GLYPHS.length));
        }
      }
      el.textContent = out;
      if (frame >= total) {
        window.clearInterval(timer);
        el.textContent = finalText;
      }
    }, 34);
  }

  heads = heads.filter(function (el) { return el.children.length === 0; });
  if (!reduced && 'IntersectionObserver' in window && heads.length) {
    var io3 = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        decode(entry.target);
        io3.unobserve(entry.target);
      });
    }, { threshold: 0.55 });
    heads.forEach(function (el) { io3.observe(el); });
  }

  /* ---------------- 封面光标光晕 ---------------- */
  var glow = document.querySelector('.cursor-glow');
  if (glow && fine && !reduced) {
    var gx = 0, gy = 0, tx = 0, ty = 0, gmoving = false, graf = 0;
    var coverEl = glow.parentNode;

    function gLoop() {
      gx += (tx - gx) * 0.12;
      gy += (ty - gy) * 0.12;
      glow.style.transform = 'translate3d(' + gx.toFixed(1) + 'px,' + gy.toFixed(1) + 'px,0)';
      if (Math.abs(tx - gx) + Math.abs(ty - gy) > 0.4) {
        graf = window.requestAnimationFrame(gLoop);
      } else {
        gmoving = false;
      }
    }

    coverEl.addEventListener('pointermove', function (e) {
      var r = coverEl.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      glow.style.opacity = '1';
      if (!gmoving) { gmoving = true; gLoop(); }
    }, { passive: true });
    coverEl.addEventListener('pointerleave', function () { glow.style.opacity = '0'; });
  }

  /* ---------------- KPI 数字滚动 ---------------- */
  function countUp(el) {
    var raw = el.textContent.trim();
    var m = raw.match(/^(\d+)([\s\S]*)$/);
    if (!m) return;
    var to = parseInt(m[1], 10);
    if (!to || to > 9999) return;
    var suffix = m[2];
    var padLen = m[1].length;
    var t0 = 0;
    var dur = 900;
    function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur);
      var eased = 1 - Math.pow(1 - k, 3);
      var val = String(Math.round(to * eased));
      while (val.length < padLen) val = '0' + val;
      el.textContent = val + suffix;
      if (k < 1) window.requestAnimationFrame(step);
    }
    el.textContent = (new Array(padLen + 1).join('0')) + suffix;
    window.requestAnimationFrame(step);
  }

  if (!reduced && 'IntersectionObserver' in window) {
    var nums = Array.prototype.slice.call(document.querySelectorAll('.s-kpi b'));
    var io2 = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        countUp(entry.target);
        io2.unobserve(entry.target);
      });
    }, { threshold: 0.6 });
    nums.forEach(function (el) { io2.observe(el); });
  }

  /* ---------------- 卡片光标光斑 ---------------- */
  if (fine && !reduced) {
    var cards = Array.prototype.slice.call(document.querySelectorAll('.card, .biz-card, .og, .tm, .fmt'));
    var pending = false;
    var last = null;
    document.addEventListener('pointermove', function (e) {
      last = e;
      if (pending) return;
      pending = true;
      window.requestAnimationFrame(function () {
        pending = false;
        var target = last && last.target;
        var card = target && target.closest ? target.closest('.card, .biz-card, .og, .tm, .fmt') : null;
        cards.forEach(function (c) { c.classList.toggle('lit', c === card); });
        if (card) {
          var r = card.getBoundingClientRect();
          card.style.setProperty('--mx', (last.clientX - r.left) + 'px');
          card.style.setProperty('--my', (last.clientY - r.top) + 'px');
        }
      });
    }, { passive: true });
  }
})();
