(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var all = function (s) { return [].slice.call(document.querySelectorAll(s)); };
  var fine = matchMedia('(pointer: fine)').matches;

  // Tiêu đề bật lên từng chữ
  var h1 = document.querySelector('.site-header h1');
  if (h1 && !h1.children.length) {
    var text = h1.textContent.trim();
    h1.setAttribute('aria-label', text);
    h1.textContent = '';
    h1.classList.add('fx-split');
    text.split(/\s+/).forEach(function (w, i) {
      var s = document.createElement('span');
      s.className = 'fx-w';
      s.setAttribute('aria-hidden', 'true');
      s.textContent = w;
      s.style.animationDelay = (0.15 + i * 0.12) + 's';
      h1.append(s, ' ');
    });
  }

  // Card hiện ra khi cuộn tới
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.filter(function (e) { return e.isIntersecting; }).forEach(function (e, i) {
        var c = e.target;
        c.style.setProperty('--d', Math.min(i, 8) * 0.09 + 's');
        c.classList.replace('fx-wait', 'fx-in');
        io.unobserve(c);
        c.addEventListener('animationend', function done(ev) {
          if (ev.animationName !== 'reveal') return;
          c.classList.remove('fx-in');
          c.style.animation = 'none';
          c.removeEventListener('animationend', done);
        });
      });
    }, { threshold: 0.12 });
    all('.card').forEach(function (c) { c.classList.add('fx-wait'); io.observe(c); });
  }

  // Đèn theo con trỏ + nghiêng 3D
  if (fine) all('.card').forEach(function (c) {
    c.addEventListener('pointermove', function (e) {
      var r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      c.style.setProperty('--mx', x + 'px');
      c.style.setProperty('--my', y + 'px');
      c.style.setProperty('--ry', ((x / r.width - 0.5) * 8).toFixed(2) + 'deg');
      c.style.setProperty('--rx', ((0.5 - y / r.height) * 8).toFixed(2) + 'deg');
    });
    c.addEventListener('pointerleave', function () {
      c.style.removeProperty('--rx');
      c.style.removeProperty('--ry');
    });
  });

  // Gợn sóng + tia sáng khi bấm
  document.addEventListener('pointerdown', function (e) {
    var b = e.target.closest('.btn, .btn-ok, .tab-btn, .theme-toggle, .guide-open-btn, .cookie-btn');
    if (!b || b.disabled) return;
    var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, s = document.createElement('span');
    s.className = 'fx-ripple';
    s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
    b.appendChild(s);
    setTimeout(function () { s.remove(); }, 750);
    if (!b.classList.contains('btn')) return;
    for (var i = 0; i < 18; i++) {
      var p = document.createElement('i'), a = Math.random() * 6.283, l = 50 + Math.random() * 90;
      p.className = 'fx-spark';
      document.body.appendChild(p);
      p.animate([
        { transform: 'translate(' + e.clientX + 'px,' + e.clientY + 'px)', opacity: 1 },
        { transform: 'translate(' + (e.clientX + Math.cos(a) * l) + 'px,' + (e.clientY + Math.sin(a) * l + 40) + 'px) scale(.2)', opacity: 0 }
      ], { duration: 700 + Math.random() * 400, easing: 'cubic-bezier(.2,.7,.4,1)' })
        .onfinish = p.remove.bind(p);
    }
  });

  // Đốm sáng bay lên
  for (var i = 0; i < (fine ? 22 : 10); i++) {
    var m = document.createElement('i');
    m.className = 'fx-mote';
    m.style.left = Math.random() * 100 + 'vw';
    m.style.setProperty('--dx', (Math.random() - 0.5) * 140 + 'px');
    m.style.animationDuration = 8 + Math.random() * 9 + 's';
    m.style.animationDelay = -Math.random() * 12 + 's';
    document.body.appendChild(m);
  }
})();
