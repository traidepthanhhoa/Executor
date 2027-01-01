// Xác minh Cloudflare Turnstile khi mở web. Qua được thì 24 giờ sau mới hỏi lại.
(function () {
  try { if (Number(localStorage.getItem('gateUntil')) > Date.now()) return; } catch (_) { }
  var box = document.createElement('div');
  box.id = 'gate';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Xác minh bạn là người thật');
  box.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:16px;text-align:center;background:var(--bg,#050505);color:var(--text,#f5f5f5);font-family:var(--font-main,system-ui)';
  box.innerHTML = '<b style="font-size:1.2rem">Xác minh bạn là người thật</b><div data-ts></div><span data-msg role="status">Đang tải xác minh…</span>';
  document.body.appendChild(box);
  var msg = box.querySelector('[data-msg]'), old = document.documentElement.style.overflow, id;
  document.documentElement.style.overflow = 'hidden';
  function close() { box.remove(); document.documentElement.style.overflow = old; }
  function verify(token) {
    msg.textContent = 'Đang kiểm tra…';
    fetch('/api/key', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'gate', turnstileToken: token }) })
      .then(function (r) {
        // Máy chủ lỗi thì mở web luôn, không khoá người dùng ở ngoài
        if (r.status >= 500) return close();
        return r.json().then(function (j) {
          // Server không hiểu lệnh 'gate' (key.js bản cũ): mở web, không giữ người dùng ở màn captcha
          if (!('ok' in j) && r.status !== 429) { console.warn('GATE_UNAVAILABLE:', r.status, j.error); return close(); }
          if (j.ok) {
            try { localStorage.setItem('gateUntil', Date.now() + 864e5); } catch (_) { }
            return close();
          }
          msg.textContent = j.error || 'Xác minh chưa đạt, thử lại nhé.';
          setTimeout(function () { turnstile.reset(id); }, 2000);
        });
      }).catch(close);
  }
  var s = document.createElement('script');
  s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  s.onload = function () {
    msg.textContent = '';
    id = turnstile.render(box.querySelector('[data-ts]'), {
      sitekey: '0x4AAAAAAHL-66qDz78BsGO3',
      action: 'gate',
      theme: 'auto',
      callback: verify,
      'error-callback': function () { msg.textContent = 'Không xác minh được. Hãy tải lại trang.'; }
    });
  };
  s.onerror = function () { msg.textContent = 'Chưa tải được xác minh. Hãy tắt trình chặn quảng cáo rồi tải lại trang.'; };
  document.head.appendChild(s);
})();
