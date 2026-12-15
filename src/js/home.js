(function () {
  'use strict';

  var canvas = document.getElementById('warp');
  if (!canvas || !canvas.getContext) return;

  var ctx = canvas.getContext('2d');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var w = 0, h = 0, dpr = 1, cx = 0, cy = 0;
  var stars = [];
  var raf = 0, running = false, last = 0, prevTs = 0;
  var mx = 0, my = 0, tmx = 0, tmy = 0;

  function star(z) {
    return {
      x: (Math.random() - 0.5) * 1.9,
      y: (Math.random() - 0.5) * 1.9,
      z: z,
      hot: Math.random() > 0.88
    };
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = w * 0.5;
    cy = h * 0.44;

    var n = Math.round(Math.min(190, Math.max(90, (w * h) / 10000)));
    stars = [];
    for (var i = 0; i < n; i++) stars.push(star(Math.random() * 980 + 20));

    if (reduced) drawStatic();
  }

  function project(s) {
    var f = 560 / s.z;
    return {
      x: cx + s.x * w * 0.55 * f + mx * 46,
      y: cy + s.y * h * 0.55 * f + my * 46
    };
  }

  function drawStatic() {
    ctx.fillStyle = '#04070a';
    ctx.fillRect(0, 0, w, h);
    for (var i = 0; i < stars.length; i++) {
      var p = project(stars[i]);
      var a = Math.min(0.85, Math.max(0.12, (1000 - stars[i].z) / 900));
      ctx.fillStyle = 'rgba(226,240,250,' + a + ')';
      ctx.fillRect(p.x, p.y, 1.4, 1.4);
    }
  }

  function frame(ts) {
    raf = window.requestAnimationFrame(frame);

    /* 限制在约 30fps，降低低配机器的 GPU / CPU 压力 */
    if (ts - prevTs < 32) return;
    prevTs = ts;

    var dt = last ? Math.min(2.4, (ts - last) / 16.7) : 1;
    last = ts;

    mx += (tmx - mx) * 0.06;
    my += (tmy - my) * 0.06;

    ctx.fillStyle = 'rgba(4,7,10,.32)';
    ctx.fillRect(0, 0, w, h);

    var speed = 2.4 + Math.sin(ts * 0.00045) * 1.15;

    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var cur = project(s);
      s.z -= speed * dt;
      if (s.z < 6) { stars[i] = star(1000); continue; }
      var prev = project(s);

      var depth = (1000 - s.z) / 1000;
      var alpha = Math.min(0.9, 0.08 + depth * 0.9);

      ctx.strokeStyle = s.hot
        ? 'rgba(120,236,255,' + alpha.toFixed(3) + ')'
        : 'rgba(214,232,244,' + (alpha * 0.8).toFixed(3) + ')';
      ctx.lineWidth = s.hot ? 1.5 : 0.9;
      ctx.beginPath();
      ctx.moveTo(cur.x, cur.y);
      ctx.lineTo(prev.x, prev.y);
      ctx.stroke();
    }
  }

  function start() {
    if (running || reduced) return;
    running = true;
    last = 0;
    prevTs = 0;
    raf = window.requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    window.cancelAnimationFrame(raf);
  }

  window.addEventListener('pointermove', function (e) {
    tmx = (e.clientX / w - 0.5) * 2;
    tmy = (e.clientY / h - 0.5) * 2;
  }, { passive: true });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) stop(); else start();
  });

  var t;
  window.addEventListener('resize', function () {
    clearTimeout(t);
    t = setTimeout(function () { stop(); resize(); start(); }, 180);
  });

  resize();
  start();

  /* ---------------- HUD 时钟 ---------------- */
  var clock = document.getElementById('clock');
  if (clock) {
    var tick = function () {
      var d = new Date();
      var p = function (n) { return n < 10 ? '0' + n : '' + n; };
      clock.textContent = p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds());
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------------- 标题字符解码 ---------------- */
  function scramble(root) {
    if (reduced || !root) return;
    var nodes = [];
    (function walk(n) {
      for (var i = 0; i < n.childNodes.length; i++) {
        var c = n.childNodes[i];
        if (c.nodeType === 3 && c.nodeValue.replace(/\s/g, '')) nodes.push(c);
        else if (c.nodeType === 1) walk(c);
      }
    })(root);

    var items = [];
    nodes.forEach(function (node) {
      var frag = document.createDocumentFragment();
      Array.prototype.forEach.call(node.nodeValue, function (ch) {
        var sp = document.createElement('span');
        sp.className = 'ch';
        sp._t = ch === ' ' ? '\u00a0' : ch;
        sp.textContent = sp._t;
        frag.appendChild(sp);
        items.push(sp);
      });
      node.parentNode.replaceChild(frag, node);
    });
    if (!items.length) return;

    var pool = '01<>[]{}=+—/\\零壹贰叁肆伍陆柒捌玖实时数字内容交付现场多媒体沉浸交互空间';
    var t0 = performance.now();
    function run(now) {
      var done = true;
      for (var i = 0; i < items.length; i++) {
        var sp = items[i];
        if (sp._done) continue;
        var dt = now - t0 - i * 24;
        if (dt < 0) { done = false; continue; }
        if (dt > 420) { sp.textContent = sp._t; sp._done = true; continue; }
        done = false;
        sp.textContent = pool.charAt((Math.random() * pool.length) | 0);
      }
      if (!done) window.requestAnimationFrame(run);
    }
    window.requestAnimationFrame(run);
  }
  window.setTimeout(function () {
    scramble(document.getElementById('title'));
    scramble(document.querySelector('.kicker'));
  }, reduced ? 0 : 220);

  /* ---------------- 点击进入内容页：即时反馈 + 停止星流 ---------------- */
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a') : null;
    if (!a) return;
    var href = a.getAttribute('href') || '';
    if (href.indexOf('deck.html') !== 0) return;
    document.body.classList.add('leaving');
    var label = a.querySelector('span');
    if (label && a.classList.contains('cta')) label.textContent = '正在进入…';
    stop();
  });

  window.addEventListener('pagehide', stop);
})();
