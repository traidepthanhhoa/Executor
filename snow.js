/* ==========================================================
   PHUC03 EXECUTOR HUB - TUYẾT RƠI CÓ VẬT LÝ THẬT ❄️
   Chỉ cần thêm 1 dòng vào index.html (trước </body>):
       <script src="snow.js" defer></script>

   Vật lý gồm:
   - Trọng lực + lực cản không khí (mỗi bông có tốc độ rơi tối đa riêng)
   - Gió thổi theo từng đợt (gust), bông nhỏ bị gió đẩy mạnh hơn bông to
   - Nhiễu loạn không khí: bông tuyết đung đưa lắc lư tự nhiên
   - Chuột/ngón tay: thổi bay tuyết quanh con trỏ
   - Bông gần (to) rơi nhanh, bông xa (nhỏ) rơi chậm -> có chiều sâu
   - Tuyết đáp xuống mép trên của card / tab / ô tìm kiếm và đọng lại
   - Gió mạnh sẽ thổi bay tuyết đọng trên card
   - Tuyết chất đống dưới đáy màn hình, tự trượt thành dốc tự nhiên
   - Quét chuột qua đống tuyết sẽ hất tuyết bay lên
   - Cuộn trang -> tuyết trôi theo (parallax)
   - Parallax: bóng Noel, chuông, rừng thông xê dịch nhẹ theo chuột (chiều sâu)
   - Có nút bông tuyết bật/tắt (nhớ lựa chọn), tự tắt nếu bật "giảm chuyển động"
   ========================================================== */
(function () {
    'use strict';

    /* ==========================================================
       ⭐ CẤU HÌNH: EXECUTOR TẢI NHIỀU NHẤT
       Điền giá trị data-executor của card (xem trong index.html).
       Ví dụ: ['client']  hoặc  ['client', 'solara']  hoặc  [] để tắt.
       Chỉ dùng làm DỰ PHÒNG khi chưa có số liệu thật từ downloads.js + /api/downloads.
       Khi đã có lượt tải thật, card tải nhiều nhất sẽ TỰ ĐỘNG được chọn.
       ========================================================== */
    var TOP_DOWNLOAD = ['client'];

    if (window.__xmasSnowLoaded) return;
    window.__xmasSnowLoaded = true;

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }

    function start() {
        var STORE_KEY = 'xmasSnow';
        var enabled = true;
        try { enabled = localStorage.getItem(STORE_KEY) !== 'off'; } catch (e) {}

        /* ---------- Gắn CSS + canvas + nút bật/tắt ---------- */
        var style = document.createElement('style');
        style.textContent =
            '.xmas-snow-canvas{position:fixed;inset:0;width:100%;height:100%;z-index:8990;' +
            'pointer-events:none;transition:opacity .5s ease}' +
            '.xmas-snow-toggle{position:fixed;bottom:24px;left:80px;width:44px;height:44px;border-radius:50%;' +
            'border:1px solid var(--border,rgba(255,255,255,.2));background:var(--card,#0f241b);color:#fff;' +
            'font-size:20px;line-height:1;cursor:pointer;z-index:9000;display:flex;align-items:center;' +
            'justify-content:center;padding:0;transition:transform .3s cubic-bezier(.22,1,.36,1),' +
            'box-shadow .3s ease,opacity .3s ease,filter .3s ease}' +
            '.xmas-snow-toggle:hover{transform:translateY(-3px) rotate(20deg);' +
            'box-shadow:0 0 16px rgba(124,200,255,.55)}' +
            '.xmas-snow-toggle.off{opacity:.55;filter:grayscale(1)}' +
            'body.modal-open .xmas-snow-toggle{opacity:0;pointer-events:none}' +
            '@media(max-width:600px){.xmas-snow-toggle{left:76px}}';
        document.head.appendChild(style);

        var canvas = document.createElement('canvas');
        canvas.className = 'xmas-snow-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(canvas);
        var ctx = canvas.getContext('2d');

        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'xmas-snow-toggle';
        btn.innerHTML = '<svg viewBox="-24 -24 48 48" width="26" height="26" fill="none" stroke="#d6f0ff" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d=\'M0 0L0 -20M0 -12L-6 -18M0 -12L6 -18M0 -6L-4 -10M0 -6L4 -10\' transform=\'rotate(0)\'/><path d=\'M0 0L0 -20M0 -12L-6 -18M0 -12L6 -18M0 -6L-4 -10M0 -6L4 -10\' transform=\'rotate(60)\'/><path d=\'M0 0L0 -20M0 -12L-6 -18M0 -12L6 -18M0 -6L-4 -10M0 -6L4 -10\' transform=\'rotate(120)\'/><path d=\'M0 0L0 -20M0 -12L-6 -18M0 -12L6 -18M0 -6L-4 -10M0 -6L4 -10\' transform=\'rotate(180)\'/><path d=\'M0 0L0 -20M0 -12L-6 -18M0 -12L6 -18M0 -6L-4 -10M0 -6L4 -10\' transform=\'rotate(240)\'/><path d=\'M0 0L0 -20M0 -12L-6 -18M0 -12L6 -18M0 -6L-4 -10M0 -6L4 -10\' transform=\'rotate(300)\'/><circle r="2.4" fill="#fff" stroke="none"/></svg>';
        btn.title = 'Bật/tắt tuyết rơi';
        btn.setAttribute('aria-label', 'Bật/tắt tuyết rơi');
        document.body.appendChild(btn);

        /* Báo cho CSS biết đã có tuyết thật -> tắt tuyết CSS cũ */
        document.documentElement.classList.add('xmas-physics-snow');

        /* ---------- Sprite hạt tuyết (vẽ sẵn 1 lần cho nhanh) ---------- */
        function makeSprite(rgb) {
            var c = document.createElement('canvas');
            c.width = c.height = 64;
            var g = c.getContext('2d');
            var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
            gr.addColorStop(0, 'rgba(' + rgb + ',1)');
            gr.addColorStop(0.3, 'rgba(' + rgb + ',0.92)');
            gr.addColorStop(0.5, 'rgba(' + rgb + ',0.35)');
            gr.addColorStop(1, 'rgba(' + rgb + ',0)');
            g.fillStyle = gr;
            g.fillRect(0, 0, 64, 64);
            return c;
        }
        var spriteDark = makeSprite('255,255,255');
        var spriteLight = makeSprite('105,160,212');
        var sprite = spriteDark;
        var light = false;

        /* ---------- Trạng thái ---------- */
        var W = 0, H = 0, dpr = 1;
        var colW = 6, cols = 0, ground = new Float32Array(0), maxGround = 26;
        var flakes = [], resting = [];
        var targetCount = 120;
        var t = 0;
        var wind = 0, gust = 0, gustTarget = 0, gustTimer = 2;
        var mx = -9999, my = -9999, mvx = 0, mvy = 0, lastMx = 0, lastMy = 0, lastMt = 0;
        var pendingScroll = 0, lastScrollY = window.pageYOffset || 0;
        var targets = [], rects = [], rectMap = new Map(), lastTargetScan = -99;
        var raf = 0, last = 0, frameNo = 0;

        function rand(a, b) { return a + Math.random() * (b - a); }

        function resize() {
            var small = window.innerWidth < 700;
            dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
            W = window.innerWidth;
            H = window.innerHeight;
            canvas.width = Math.round(W * dpr);
            canvas.height = Math.round(H * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            var newCols = Math.ceil(W / colW) + 2;
            if (newCols !== cols) {
                var ng = new Float32Array(newCols);
                for (var i = 0; i < newCols; i++) ng[i] = ground[Math.min(i, cols - 1)] || 0;
                ground = ng;
                cols = newCols;
            }
            maxGround = H < 500 ? 16 : (small ? 18 : 26);
            targetCount = Math.max(60, Math.min(small ? 85 : 190, Math.round(W * H / 9500)));
        }

        /* ---------- Tạo bông tuyết ---------- */
        function reset(f, anywhere) {
            var z = Math.random();
            f.z = z;
            f.r = 0.7 + z * 2.4;                 // bán kính
            f.vt = 26 + z * 64;                  // vận tốc rơi tối đa (px/s)
            f.wr = 1.25 - z * 0.65;              // độ nhạy với gió (nhỏ = nhạy)
            f.sway = rand(6, 18);                // biên độ lắc
            f.freq = rand(0.8, 2.4);
            f.phase = rand(0, 6.283);
            f.x = rand(0, W);
            f.y = anywhere ? rand(0, H) : rand(-30, -4);
            f.vx = 0;
            f.vy = f.vt * rand(0.5, 1);
            return f;
        }

        function makeFlake(anywhere) { return reset({}, anywhere); }

        /* ---------- Đống tuyết dưới đáy ---------- */
        function groundAt(x) {
            var i = x / colW, i0 = i | 0, fr = i - i0;
            var a = ground[i0] || 0, b = ground[i0 + 1] || 0;
            return a + (b - a) * fr;
        }

        function addSnow(x, size) {
            var i = (x / colW) | 0;
            if (i < 1 || i >= cols - 1) return;
            var room = Math.max(0, 1 - ground[i] / maxGround); // càng cao càng khó chất thêm
            var a = 2.6 * size * room;
            ground[i] += a;
            ground[i - 1] += a * 0.45;
            ground[i + 1] += a * 0.45;
        }

        function relaxGround(dt) {
            var slope = colW * 0.8;              // góc nghỉ tự nhiên của tuyết
            for (var pass = 0; pass < 2; pass++) {
                for (var i = 0; i < cols - 1; i++) {
                    var d = ground[i] - ground[i + 1];
                    if (d > slope) { var m = (d - slope) * 0.25; ground[i] -= m; ground[i + 1] += m; }
                    else if (d < -slope) { var m2 = (-d - slope) * 0.25; ground[i] += m2; ground[i + 1] -= m2; }
                }
            }
            var melt = 1 - 0.0015 * dt;          // tan rất chậm
            for (var j = 0; j < cols; j++) {
                ground[j] *= melt;
                if (ground[j] > maxGround) ground[j] = maxGround;
                if (ground[j] < 0.02) ground[j] = 0;
            }
        }

        /* ---------- Các vật thể tuyết có thể đậu lên ---------- */
        function scanTargets() {
            targets = Array.prototype.slice.call(
                document.querySelectorAll('.card, .tab-bar, .premium-banner, .search-box')
            );
        }

        function updateRects() {
            rects.length = 0;
            rectMap.clear();
            for (var i = 0; i < targets.length; i++) {
                var el = targets[i];
                var r = el.getBoundingClientRect();
                if (r.width < 40 || r.bottom < 0 || r.top > H || r.top < 4) continue;
                var o = { el: el, l: r.left, r: r.right, t: r.top, n: 0 };
                rects.push(o);
                rectMap.set(el, o);
            }
        }

        /* ---------- Gió ---------- */
        function updateWind(dt) {
            gustTimer -= dt;
            if (gustTimer <= 0) {
                var strong = Math.random() < 0.22;
                gustTarget = (Math.random() - 0.5) * (strong ? 190 : 80);
                gustTimer = rand(3, 8);
            }
            gust += (gustTarget - gust) * (1 - Math.exp(-dt * 0.7));
            wind = 9 * Math.sin(t * 0.11) + 5 * Math.sin(t * 0.37 + 1.3) + gust;
        }

        /* ---------- Bước mô phỏng ---------- */
        function step(dt) {
            t += dt;
            frameNo++;
            updateWind(dt);

            if (t - lastTargetScan > 1.2) { scanTargets(); lastTargetScan = t; }
            updateRects();

            var decay = Math.exp(-dt * 6);
            mvx *= decay; mvy *= decay;

            var scrollShift = pendingScroll;
            pendingScroll = 0;

            var kx = Math.min(1, dt * 1.9);
            var ky = Math.min(1, dt * 1.5);
            var R = 115, R2 = R * R;

            for (var i = flakes.length - 1; i >= 0; i--) {
                var f = flakes[i];
                var prevBottom = f.y + f.r;

                f.phase += f.freq * dt;
                var swayX = Math.sin(f.phase) * f.sway;
                var swayY = Math.cos(f.phase * 0.7) * 5;

                f.vx += (wind * f.wr + swayX - f.vx) * kx;
                f.vy += (f.vt + swayY - f.vy) * ky;

                /* chuột / ngón tay thổi tuyết */
                var dx = f.x - mx, dy = f.y - my, d2 = dx * dx + dy * dy;
                if (d2 < R2) {
                    var d = Math.sqrt(d2) || 1;
                    var k = 1 - d / R;
                    k *= k;
                    f.vx += (dx / d * 520 + mvx * 0.9) * k * f.wr * dt;
                    f.vy += (dy / d * 520 + mvy * 0.9) * k * f.wr * dt;
                }

                f.x += f.vx * dt;
                f.y += f.vy * dt - scrollShift * (0.15 + f.z * 0.35);

                if (f.x < -12) f.x = W + 12;
                else if (f.x > W + 12) f.x = -12;

                var landed = false;

                /* đáp lên card (chỉ bông gần mới đậu được) */
                if (f.z > 0.45 && f.vy > 0) {
                    for (var c = 0; c < rects.length; c++) {
                        var rc = rects[c];
                        if (f.x > rc.l + 4 && f.x < rc.r - 4 && prevBottom <= rc.t + 0.5 && f.y + f.r >= rc.t) {
                            if (rc.n < 26) {
                                rc.n++;
                                var life = rand(5, 11);
                                resting.push({
                                    el: rc.el, ox: f.x - rc.l, z: f.z, r: f.r * 0.85,
                                    life: life, max: life, lift: rand(0, 1.8)
                                });
                            }
                            landed = true;
                            break;
                        }
                    }
                }

                /* chạm đất -> chất thành đống */
                if (!landed && f.y + f.r >= H - groundAt(f.x)) {
                    addSnow(f.x, 0.5 + f.z * 0.9);
                    landed = true;
                }

                if (landed || f.y > H + 20 || f.y < -80) {
                    if (flakes.length > targetCount) {
                        flakes[i] = flakes[flakes.length - 1];
                        flakes.pop();
                    } else {
                        reset(f, false);
                    }
                }
            }

            /* bổ sung nếu thiếu (sau khi đổi kích thước...) */
            while (flakes.length < targetCount) flakes.push(makeFlake(false));

            /* tuyết đọng trên card: tan dần, gió mạnh thổi bay */
            var cap = Math.abs(gust);
            for (var j = resting.length - 1; j >= 0; j--) {
                var o = resting[j];
                var r2 = rectMap.get(o.el);
                o.life -= dt;
                if (!r2 || o.life <= 0) { resting.splice(j, 1); continue; }
                if (cap > 45 && Math.random() < dt * (cap / 45) * 0.7) {
                    var nf = makeFlake(false);
                    nf.z = o.z; nf.r = o.r / 0.85;
                    nf.vt = 26 + o.z * 64; nf.wr = 1.25 - o.z * 0.65;
                    nf.x = r2.l + o.ox;
                    nf.y = r2.t - nf.r;
                    nf.vx = gust * 0.9;
                    nf.vy = -rand(10, 60);
                    flakes.push(nf);
                    resting.splice(j, 1);
                }
            }

            /* quét chuột qua đống tuyết -> hất tuyết bay lên */
            var speed = Math.sqrt(mvx * mvx + mvy * mvy);
            if (mx > -1000 && speed > 160 && my > H - maxGround - 55) {
                var c0 = Math.max(0, ((mx - 70) / colW) | 0);
                var c1 = Math.min(cols - 1, ((mx + 70) / colW) | 0);
                for (var ci = c0; ci <= c1; ci++) {
                    var kk = 1 - Math.abs(ci * colW - mx) / 70;
                    if (kk <= 0 || ground[ci] < 0.3) continue;
                    var take = ground[ci] * 0.22 * kk * Math.min(1, speed / 700);
                    ground[ci] -= take;
                    if (take > 0.12 && Math.random() < 0.35 && flakes.length < targetCount * 1.5) {
                        var kf = makeFlake(false);
                        kf.z = rand(0.5, 1); kf.r = 0.8 + kf.z * 1.8;
                        kf.vt = 26 + kf.z * 64; kf.wr = 1.25 - kf.z * 0.65;
                        kf.x = ci * colW;
                        kf.y = H - ground[ci] - 2;
                        kf.vx = mvx * 0.35 + rand(-30, 30);
                        kf.vy = -rand(60, 220);
                        flakes.push(kf);
                    }
                }
            }

            relaxGround(dt);

            if (frameNo % 20 === 0) {
                light = !!document.querySelector('[data-theme="light"]');
                sprite = light ? spriteLight : spriteDark;
            }
        }

        /* ---------- Vẽ ---------- */
        function draw() {
            ctx.clearRect(0, 0, W, H);

            /* đống tuyết */
            var any = false;
            for (var i = 0; i < cols; i++) { if (ground[i] > 0.25) { any = true; break; } }
            if (any) {
                var top = H - maxGround - 4;
                var gr = ctx.createLinearGradient(0, top, 0, H);
                if (light) { gr.addColorStop(0, 'rgba(226,238,250,0.97)'); gr.addColorStop(1, 'rgba(190,212,236,0.97)'); }
                else       { gr.addColorStop(0, 'rgba(255,255,255,0.97)'); gr.addColorStop(1, 'rgba(206,226,248,0.97)'); }
                ctx.fillStyle = gr;
                ctx.beginPath();
                ctx.moveTo(0, H);
                ctx.lineTo(0, H - ground[0]);
                for (var j = 1; j < cols - 1; j++) {
                    var x0 = j * colW, y0 = H - ground[j];
                    var x1 = (j + 1) * colW, y1 = H - ground[j + 1];
                    ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
                }
                ctx.lineTo(W + colW * 2, H - ground[cols - 1]);
                ctx.lineTo(W + colW * 2, H);
                ctx.closePath();
                ctx.fill();
            }

            /* bông tuyết đang rơi */
            for (var k = 0; k < flakes.length; k++) {
                var f = flakes[k];
                var s = f.r * 5;
                ctx.globalAlpha = 0.35 + f.z * 0.65;
                ctx.drawImage(sprite, f.x - s / 2, f.y - s / 2, s, s);
            }

            /* tuyết đọng trên card */
            for (var m = 0; m < resting.length; m++) {
                var o = resting[m];
                var rc = rectMap.get(o.el);
                if (!rc) continue;
                var fade = Math.min(1, o.life / 1.3);
                var s2 = o.r * 5.2;
                ctx.globalAlpha = (0.5 + o.z * 0.5) * fade;
                ctx.drawImage(sprite, rc.l + o.ox - s2 / 2, rc.t - o.r * 0.9 - o.lift * 0.4 - s2 / 2 + 2, s2, s2);
            }
            ctx.globalAlpha = 1;
        }

        /* ---------- Vòng lặp ---------- */
        function frame(now) {
            raf = requestAnimationFrame(frame);
            var dt = (now - last) / 1000;
            last = now;
            if (dt <= 0) return;
            if (dt > 0.05) dt = 0.05;
            step(dt);
            draw();
        }

        function run() {
            if (raf) return;
            canvas.style.opacity = '1';
            last = performance.now();
            raf = requestAnimationFrame(frame);
        }

        function stop() {
            if (raf) cancelAnimationFrame(raf);
            raf = 0;
            canvas.style.opacity = '0';
            setTimeout(function () { if (!raf) ctx.clearRect(0, 0, W, H); }, 520);
        }

        function setEnabled(v) {
            enabled = v;
            btn.classList.toggle('off', !v);
            btn.setAttribute('aria-pressed', v ? 'true' : 'false');
            try { localStorage.setItem(STORE_KEY, v ? 'on' : 'off'); } catch (e) {}
            if (v) run(); else stop();
        }

        /* ---------- Parallax: đồ trang trí xê dịch theo chuột (tạo chiều sâu) ---------- */
        var pxEls = [], ptx = 0, pty = 0, pcx = 0, pcy = 0, pRaf = 0;
        function scanParallax() {
            pxEls = ['.site-header', '.tab-bar', 'footer']
                .map(function (q) { return document.querySelector(q); })
                .filter(Boolean);
        }
        function pTick() {
            pcx += (ptx - pcx) * 0.08;
            pcy += (pty - pcy) * 0.08;
            var xs = pcx.toFixed(3), ys = pcy.toFixed(3);
            for (var i = 0; i < pxEls.length; i++) {
                pxEls[i].style.setProperty('--px', xs);
                pxEls[i].style.setProperty('--py', ys);
            }
            if (Math.abs(ptx - pcx) > 0.002 || Math.abs(pty - pcy) > 0.002) {
                pRaf = requestAnimationFrame(pTick);
            } else {
                pRaf = 0;
            }
        }
        function setParallax(nx, ny) {
            ptx = (nx - 0.5) * 2;
            pty = (ny - 0.5) * 2;
            if (!pxEls.length) scanParallax();
            if (!pRaf) pRaf = requestAnimationFrame(pTick);
        }

        /* ---------- Sự kiện ---------- */
        window.addEventListener('resize', resize);

        window.addEventListener('scroll', function () {
            var y = window.pageYOffset || 0;
            pendingScroll += y - lastScrollY;
            lastScrollY = y;
        }, { passive: true });

        window.addEventListener('pointermove', function (e) {
            var now = performance.now();
            var dtm = (now - lastMt) / 1000;
            if (dtm > 0 && dtm < 0.2) {
                var vx = (e.clientX - lastMx) / dtm;
                var vy = (e.clientY - lastMy) / dtm;
                mvx += (Math.max(-1500, Math.min(1500, vx)) - mvx) * 0.5;
                mvy += (Math.max(-1500, Math.min(1500, vy)) - mvy) * 0.5;
            }
            mx = e.clientX; my = e.clientY;
            lastMx = mx; lastMy = my; lastMt = now;
            if (e.pointerType !== 'touch') setParallax(e.clientX / W, e.clientY / H);
        }, { passive: true });

        function mouseGone() { mx = my = -9999; setParallax(0.5, 0.5); }
        document.addEventListener('mouseleave', mouseGone);
        window.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') mouseGone(); });
        window.addEventListener('pointercancel', mouseGone);

        btn.addEventListener('click', function () { setEnabled(!enabled); });

        /* ---------- Đánh dấu executor tải nhiều nhất ----------
           Ưu tiên 1: nếu card có data-downloads="123" -> chọn card cao nhất.
           Ưu tiên 2: dùng danh sách TOP_DOWNLOAD ở đầu file. */
        function markTopDownload() {
            var cards = document.querySelectorAll('.card[data-executor]');
            if (!cards.length) return;
            var best = null, max = -1, hasCounts = false;
            for (var i = 0; i < cards.length; i++) {
                var raw = cards[i].getAttribute('data-downloads');
                if (raw === null) continue;
                hasCounts = true;
                var v = parseInt(String(raw).replace(/[^\d]/g, ''), 10);
                if (!isNaN(v) && v > max) { max = v; best = cards[i]; }
            }
            for (var k = 0; k < cards.length; k++) {
                var on = hasCounts
                    ? cards[k] === best
                    : TOP_DOWNLOAD.indexOf(cards[k].getAttribute('data-executor')) !== -1;
                cards[k].classList.toggle('card-top', on);
            }
        }
        markTopDownload();
        setInterval(markTopDownload, 1500);

        /* ---------- Khởi động ---------- */
        resize();
        scanTargets();
        for (var n = 0; n < targetCount; n++) flakes.push(makeFlake(true));
        setEnabled(enabled);

        /* API nhỏ để chỉnh từ ngoài nếu cần */
        window.XmasSnow = {
            toggle: function () { setEnabled(!enabled); },
            on: function () { setEnabled(true); },
            off: function () { setEnabled(false); }
        };
    }
})();
