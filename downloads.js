/* ==========================================================
   ĐẾM & HIỂN THỊ LƯỢT TẢI (phía trình duyệt)
   Thêm vào index.html (sau script.js):
       <script src="downloads.js" defer></script>

   - Bấm Download -> gửi +1 lên /api/downloads (mỗi executor tối đa 1 lần / giờ / người)
   - Hiện "⬇ 1,2K lượt tải" trên từng card
   - Gắn data-downloads cho card -> snow.js tự đánh dấu TOP DOWNLOAD
   - Nếu API chưa cài / lỗi: im lặng, trang vẫn chạy bình thường
   ========================================================== */
(function () {
    'use strict';

    var API = '/api/downloads';
    var COOLDOWN_MS = 60 * 60 * 1000;
    var REFRESH_MS = 90 * 1000;
    var ICON = '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" ' +
        'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        '<path d="M12 3v12M7 11l5 5 5-5M5 21h14"/></svg>';

    var counts = {};
    var total = 0;

    function fmt(n) {
        if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '').replace('.', ',') + 'M';
        if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '').replace('.', ',') + 'K';
        return String(n);
    }

    function apply(data) {
        if (!data || !data.counts) return;
        counts = data.counts;
        total = 0;
        Object.keys(counts).forEach(function (k) { total += counts[k] || 0; });
        render();
    }

    function render() {
        var cards = document.querySelectorAll('.card[data-executor]');
        for (var i = 0; i < cards.length; i++) {
            var card = cards[i];
            var key = card.getAttribute('data-executor');
            var premium = card.classList.contains('card-premium');
            var n = counts[key] || 0;

            /* Premium là mua hàng, không tham gia bảng xếp hạng tải */
            if (premium || total <= 0) card.removeAttribute('data-downloads');
            else card.setAttribute('data-downloads', String(n));

            var host = card.querySelector('.card-updated');
            var el = card.querySelector('.dl-count');
            if (!premium && n > 0 && host) {
                if (!el) {
                    el = document.createElement('span');
                    el.className = 'dl-count';
                    host.appendChild(el);
                }
                el.innerHTML = ICON + '<span>' + fmt(n) + ' lượt tải</span>';
                el.title = n.toLocaleString('vi-VN') + ' lượt tải';
            } else if (el) {
                el.remove();
            }
        }
    }

    function load() {
        fetch(API, { headers: { Accept: 'application/json' } })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(apply)
            .catch(function () { /* API chưa cài -> bỏ qua */ });
    }

    function track(key) {
        var lsKey = 'dlc:' + key;
        try {
            var last = parseInt(localStorage.getItem(lsKey) || '0', 10);
            if (last && Date.now() - last < COOLDOWN_MS) return;
            localStorage.setItem(lsKey, String(Date.now()));
        } catch (e) { /* bỏ qua */ }

        fetch(API, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key: key }),
            keepalive: true
        })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(apply)
            .catch(function () { /* bỏ qua */ });
    }

    /* Bắt cú bấm nút Download (nút bị khóa/bảo trì/sắp ra mắt sẽ không phát sinh click) */
    document.addEventListener('click', function (e) {
        var btn = e.target.closest && e.target.closest('[data-role="download"]');
        if (!btn || btn.disabled) return;
        var card = btn.closest('.card[data-executor]');
        if (!card || card.classList.contains('card-premium')) return;
        track(card.getAttribute('data-executor'));
    }, true);

    load();
    setInterval(load, REFRESH_MS);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) load(); });
})();
