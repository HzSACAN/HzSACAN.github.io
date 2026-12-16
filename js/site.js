// Tema geçişi, hareket denetimi, mobil menü, e-posta kopyalama, kart ışığı ve fareyi izleyen kayan yıldız izi.
// Hepsi zenginleştirme: JavaScript çalışmasa da içerik eksiksiz okunur.
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  // Hareket "açık" mı: sistem ayarı ve kullanıcının durdur düğmesi birlikte karar verir.
  function motionOn() { return !reduceMotion.matches && root.dataset.motion !== 'paused'; }

  /* ---------- Hareketi durdur / başlat ---------- */
  var motionButton = document.querySelector('.motion-toggle');
  try { if (localStorage.getItem('hareket') === 'paused') root.dataset.motion = 'paused'; } catch (e) {}
  function syncMotionButton() {
    if (!motionButton) return;
    // Sistem zaten hareketi azaltıyorsa düğmeye gerek yok.
    motionButton.hidden = reduceMotion.matches;
    var paused = root.dataset.motion === 'paused';
    motionButton.setAttribute('aria-label', paused ? motionButton.dataset.labelPlay : motionButton.dataset.labelPause);
    motionButton.title = motionButton.getAttribute('aria-label');
  }
  if (motionButton) {
    motionButton.addEventListener('click', function () {
      if (root.dataset.motion === 'paused') delete root.dataset.motion; else root.dataset.motion = 'paused';
      try { localStorage.setItem('hareket', root.dataset.motion || 'on'); } catch (e) {}
      syncMotionButton();
    });
    reduceMotion.addEventListener('change', syncMotionButton);
    syncMotionButton();
  }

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
    var applyTheme = function () {
      root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light';
      try { localStorage.setItem('tema', root.dataset.theme); } catch (e) {}
      syncThemeButton();
    };
    themeButton.addEventListener('click', function () {
      // Yeni tema, düğmeden dışarı doğru büyüyen bir daireyle yayılır (View Transitions).
      if (!document.startViewTransition || !motionOn()) { applyTheme(); return; }
      var r = themeButton.getBoundingClientRect();
      var x = r.left + r.width / 2, y = r.top + r.height / 2;
      var radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      var transition = document.startViewTransition(applyTheme);
      transition.ready.then(function () {
        document.documentElement.animate(
          { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
          { duration: 650, easing: 'cubic-bezier(.2, .7, .2, 1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(function () { /* Geçiş yarıda kesildiyse (ör. pencere boyutu değişti) tema zaten uygulandı. */ });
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
        burst(button);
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

  /* Kopyalanınca düğmeden saçılan küçük yıldızlar */
  function burst(el) {
    if (!motionOn() || !el.animate) return;
    var r = el.getBoundingClientRect();
    for (var i = 0; i < 12; i++) {
      var star = document.createElement('span');
      star.className = 'burst-star';
      star.setAttribute('aria-hidden', 'true');
      star.style.left = (r.left + r.width / 2) + 'px';
      star.style.top = (r.top + r.height / 2) + 'px';
      document.body.appendChild(star);
      var angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.4;
      var dist = 36 + Math.random() * 34;
      star.animate(
        [{ transform: 'translate(-50%, -50%) scale(1)', opacity: 1 },
         { transform: 'translate(calc(-50% + ' + Math.cos(angle) * dist + 'px), calc(-50% + ' + Math.sin(angle) * dist + 'px)) scale(.2)', opacity: 0 }],
        { duration: 650 + Math.random() * 250, easing: 'cubic-bezier(.2, .7, .2, 1)' }
      ).onfinish = (function (s) { return function () { s.remove(); }; })(star);
    }
  }

  /* ---------- Menüde o an okunan bölüm ---------- */
  var navLinks = document.querySelectorAll('.main-nav a[href^="#"]');
  if (navLinks.length && 'IntersectionObserver' in window) {
    var byId = {};
    navLinks.forEach(function (a) { byId[a.getAttribute('href').slice(1)] = a; });
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        navLinks.forEach(function (a) { a.removeAttribute('aria-current'); });
        var link = byId[entry.target.id];
        if (link) link.setAttribute('aria-current', 'location');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('main section[id]').forEach(function (sec) { sectionObserver.observe(sec); });
  }

  /* ---------- Kart ışığı ve mıknatıslı düğmeler (yalnız fare) ---------- */
  if (finePointer.matches) {
    document.querySelectorAll('.showcase, .id-card, .tl-card, .interest, .certs a, .finale-dock').forEach(function (el) {
      el.classList.add('has-glow');
      el.addEventListener('pointermove', function (event) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (event.clientX - r.left) + 'px');
        el.style.setProperty('--my', (event.clientY - r.top) + 'px');
      });
    });
    document.querySelectorAll('.button-primary').forEach(function (btn) {
      btn.addEventListener('pointermove', function (event) {
        if (!motionOn()) return;
        var r = btn.getBoundingClientRect();
        btn.style.setProperty('--tx', ((event.clientX - r.left) / r.width - 0.5) * 8 + 'px');
        btn.style.setProperty('--ty', ((event.clientY - r.top) / r.height - 0.5) * 8 + 'px');
      });
      btn.addEventListener('pointerleave', function () {
        btn.style.removeProperty('--tx'); btn.style.removeProperty('--ty');
      });
    });
  }

  /* ---------- Beceri süzgeci ---------- */
  // JavaScript yoksa süzgeç gizli kalır ve bütün etiketler görünür.
  var filter = document.querySelector('.skill-filter');
  if (filter) {
    var skills = document.querySelectorAll('.skill-cloud li');
    // Etiketler kaydırınca küçük adımlarla, sırayla belirsin.
    skills.forEach(function (li, i) { li.style.setProperty('--i', (i % 9) * 0.6); });
    filter.hidden = false;
    filter.addEventListener('click', function (event) {
      var button = event.target.closest('button[data-filter]');
      if (!button) return;
      var cat = button.dataset.filter;
      filter.querySelectorAll('button').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === button));
      });
      skills.forEach(function (li) {
        li.classList.toggle('is-dim', cat !== 'all' && li.dataset.cat !== cat);
      });
    });
  }

  /* ---------- Kayan yıldız izi ---------- */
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
    if (!motionOn() || event.pointerType !== 'mouse') return;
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
      p.x += p.vx; p.y += p.vy; p.life -= p.spark ? 0.03 : 0.055;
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
