// Tema geçişi, mobil menü, e-posta kopyalama ve fareyi izleyen kayan yıldız izi.
// Hepsi zenginleştirme: JavaScript çalışmasa da içerik eksiksiz okunur.
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Tema ---------- */
  var themeButton = document.querySelector('.theme-toggle');
  function syncThemeButton() {
    if (!themeButton) return;
    var isLight = root.dataset.theme === 'light';
    themeButton.setAttribute('aria-label', isLight ? themeButton.dataset.labelDark : themeButton.dataset.labelLight);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', isLight ? '#edf3fa' : '#040a17');
  }
  if (themeButton) {
    themeButton.addEventListener('click', function () {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem('tema', root.dataset.theme); } catch (e) {}
      syncThemeButton();
    });
    syncThemeButton();
  }

  /* ---------- Yapışık başlık ---------- */
  var header = document.querySelector('.site-header');
  if (header) {
    var syncStuck = function () {
      var r = header.getBoundingClientRect();
      header.classList.toggle('is-stuck', r.top <= 0 && window.scrollY > 0);
      // Köşe parçalarının sayfa arka planıyla hizalanması için görüntü alanındaki konumları.
      header.style.setProperty('--hx', (r.left - 1) + 'px');
      header.style.setProperty('--hr', (r.right - 33) + 'px');
      header.style.setProperty('--vw', document.documentElement.clientWidth + 'px');
      header.style.setProperty('--vh', window.innerHeight + 'px');
    };
    window.addEventListener('scroll', syncStuck, { passive: true });
    window.addEventListener('resize', syncStuck);
    syncStuck();
  }

  /* ---------- Mobil menü ---------- */
  var menuButton = document.querySelector('.menu-toggle');
  var menu = document.getElementById('ana-menu');
  function setMenu(open) {
    if (!menuButton || !menu) return;
    menu.classList.toggle('is-open', open);
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? menuButton.dataset.labelClose : menuButton.dataset.labelOpen);
  }
  if (menuButton && menu) {
    menuButton.addEventListener('click', function () {
      setMenu(menuButton.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', function (event) {
      if (event.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menu.classList.contains('is-open')) { setMenu(false); menuButton.focus(); }
    });
    document.addEventListener('click', function (event) {
      if (menu.classList.contains('is-open') && !event.target.closest('.header-tools')) setMenu(false);
    });
  }

  /* ---------- E-posta kopyalama ---------- */
  document.querySelectorAll('.copy-mail').forEach(function (button) {
    var label = button.querySelector('.copy-label');
    var original = label ? label.textContent : '';
    button.addEventListener('click', function () {
      var text = button.dataset.copy;
      var done = function () {
        button.classList.add('is-done');
        if (label) label.textContent = button.dataset.done;
        setTimeout(function () { button.classList.remove('is-done'); if (label) label.textContent = original; }, 1800);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () { window.location.href = 'mailto:' + text; });
      } else {
        window.location.href = 'mailto:' + text;
      }
    });
  });

  /* ---------- Kayan yıldız izi ---------- */
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  if (!finePointer.matches) return;

  var canvas = document.createElement('canvas');
  canvas.className = 'star-trail';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.appendChild(canvas);
  var ctx = canvas.getContext('2d');
  var dpr = 1, width = 0, height = 0;
  var particles = [];
  var head = null;
  var last = null;
  var running = false;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function colors() {
    return root.dataset.theme === 'light'
      ? { core: '11,108,140', glow: '47,111,208' }
      : { core: '139,238,245', glow: '43,214,231' };
  }

  window.addEventListener('pointermove', function (event) {
    if (reduceMotion.matches || event.pointerType !== 'mouse') return;
    var x = event.clientX, y = event.clientY;
    if (last) {
      var dx = x - last.x, dy = y - last.y;
      var dist = Math.hypot(dx, dy);
      // Hızlı harekette daha uzun bir kuyruk: aradaki noktaları doldur.
      var steps = Math.min(8, Math.floor(dist / 6));
      for (var i = 0; i < steps; i++) {
        var t = i / Math.max(steps, 1);
        particles.push({
          x: last.x + dx * t, y: last.y + dy * t,
          vx: -dx * 0.012 + (Math.random() - 0.5) * 0.25,
          vy: -dy * 0.012 + (Math.random() - 0.5) * 0.25,
          life: 1, size: 0.6 + Math.random() * 1.3,
          spark: Math.random() < 0.12
        });
      }
    }
    last = { x: x, y: y };
    head = { x: x, y: y, life: 1 };
    if (particles.length > 260) particles.splice(0, particles.length - 260);
    if (!running) { running = true; requestAnimationFrame(tick); }
  }, { passive: true });

  document.addEventListener('pointerleave', function () { last = null; });

  function tick() {
    ctx.clearRect(0, 0, width, height);
    var c = colors();
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.x += p.vx; p.y += p.vy; p.life -= p.spark ? 0.018 : 0.035;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      ctx.beginPath();
      ctx.fillStyle = 'rgba(' + (p.spark ? '255,255,255' : c.core) + ',' + (p.life * 0.75).toFixed(3) + ')';
      ctx.arc(p.x, p.y, p.size * (0.4 + p.life * 0.6), 0, Math.PI * 2);
      ctx.fill();
    }
    if (head) {
      head.life -= 0.04;
      if (head.life > 0) {
        var g = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 14);
        g.addColorStop(0, 'rgba(' + c.core + ',' + (0.55 * head.life).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(' + c.glow + ',0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(head.x, head.y, 14, 0, Math.PI * 2); ctx.fill();
      } else { head = null; }
    }
    if (particles.length || head) requestAnimationFrame(tick);
    else { running = false; ctx.clearRect(0, 0, width, height); }
  }
})();
