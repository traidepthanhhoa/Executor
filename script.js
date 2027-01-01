/* ==========================================================
   KHO TỔNG HỢP - SCRIPT
   Toàn bộ code nằm trong IIFE để không rò rỉ biến global.
   ========================================================== */
(function () {
    'use strict';

    // ============================================================
    // CẤU HÌNH BẢO TRÌ (true = đang bảo trì)
    // ============================================================
    const MAINTENANCE_MODE = {
        client: false, D32: true, sillicateglobal: false, sillicatevng: false, pc: false, px: false, pv: false,
        solara: false, xeno: false, umi: false, volcano: false, nam: false, nexomia: false,
        supq: false, zynova: true, saiko: true, vortex: false, yubx: false, codex: false,
        athena: false, rosemary: false, fluxus: true, bytebreaker: false, silicate: false,
        mist: false, sailfish: false, z4: false, mindo: false, xylo: false, flow: false,
        worldclient: false, yuari: false, luna: false, madius: false,
        emberly: true, fluxusz: true, xinject: false, bunni: true,
        'yuari-ext': false, 'fluxusz-ext': false, 'vexor-ext': false,
        'worldclient-ext': false, 'rift-ext': false, 'erbium-ext': false,
        pottasium: false, 'delta-paid': false, 'real-paid': false,
        volt: false, wave: false, isaeva: false
    };

    // ============================================================
    // CẤU HÌNH UPCOMING (true = sắp ra mắt, chưa cho tải)
    // Ưu tiên hiển thị: Upcoming > Bảo trì > Online
    // Ví dụ: const UPCOMING = { Athena: true, 'newexec': true };
    // Khi executor ra mắt: xóa dòng ở đây và thêm link vào DOWNLOADS.
    // ============================================================
    const UPCOMING = {
        
    };

    // ============================================================
    // CẤU HÌNH DOWNLOAD
    // ============================================================
    const DOWNLOADS = {
        client: { url: 'https://vuotnhanh.com/Lfg6', filename: 'Delta.apk' },
        D32: { url: 'https://vuotnhanh.com/1BjJ', filename: 'Delta-32.apk' },
        sillicateglobal: { url: 'https://vuotnhanh.com/Zum9' },
        sillicatevng: { url: 'https://vuotnhanh.com/TebV' },
        pc: { url: 'https://vuotnhanh.com/a7ku', filename: 'Executor-Real.zip' },
        px: { url: 'https://vuotnhanh.com/bCJT', filename: 'Executor-Medium.zip' },
        pv: { url: 'https://vuotnhanh.com/j39y', filename: 'Executor-Velocity.zip' },
        solara: { url: 'https://vuotnhanh.com/PEVM', filename: 'Solara.exe' },
        xeno: { url: 'https://vuotnhanh.com/5rrm', filename: 'Xeno.exe' },
        umi: { url: 'https://vuotnhanh.com/Atyd', filename: 'Umi.exe' },
        volcano: { url: 'https://vuotnhanh.com/5ID3', filename: 'Volcano.exe' },
        nam: { url: 'https://vuotnhanh.com/Jkkf', filename: 'Nam.exe' },
        nexomia: { url: 'https://vuotnhanh.com/btLQ', filename: 'Nexomia.exe' },
        supq: { url: 'https://vuotnhanh.com/Vew6', filename: 'supQ.exe' },
        zynova: { url: 'https://vuotnhanh.com/hjbf', filename: 'Zynova.exe' },
        saiko: { url: 'https://vuotnhanh.com/JLGd', filename: 'Saiko.exe' },
        vortex: { url: 'https://vuotnhanh.com/OuPy', filename: 'Vortex.exe' },
        yubx: { url: 'https://vuotnhanh.com/DXWz', filename: 'Yub-X.exe' },
        codex: { url: 'https://vuotnhanh.com/ITGM', filename: 'CodeX.exe' },
        athena: { url: 'https://vuotnhanh.com/J7N1' },
        z4: { url: 'https://vuotnhanh.com/npdP' },
        rosemary: { url: 'https://vuotnhanh.com/BkY9' },
        fluxus: { url: 'https://vuotnhanh.com/3sW6' },
        bytebreaker: { url: 'https://vuotnhanh.com/D64U' },
        sailfish: { url: 'https://vuotnhanh.com/Nwc4' },
        silicate: { url: 'https://vuotnhanh.com/d6JN' },
        mist: { url: 'https://vuotnhanh.com/tFDy' },
        xylo: { url: 'https://vuotnhanh.com/DRs8' },
        mindo: { url: 'https://vuotnhanh.com/8QMK' },
        flow: { url: 'https://vuotnhanh.com/JhGT' },
        worldclient: { url: 'https://vuotnhanh.com/xaAE', filename: 'World-Client.exe' },
        aevix: { url: 'https://vuotnhanh.com/E0W7', filename: 'Aevix.exe' },
        yuari: { url: 'https://link4sub.com/wa6kdks2', filename: 'Yuari.exe' },
        luna: { url: 'https://vuotnhanh.com/YBcc' },
        madius: { url: 'https://vuotnhanh.com/UXW9', filename: 'Madius.exe' },
        emberly: { url: 'https://vuotnhanh.com/z93t', filename: 'Emberly.exe' },
        fluxusz: { url: 'https://vuotnhanh.com/rWgU', filename: 'FluxusZ.exe' },
        xinject: { url: 'https://vuotnhanh.com/WC8R', filename: 'XInject.exe' },
        bunni: { url: 'https://vuotnhanh.com/OsUf', filename: 'Bunni.exe' },
        'yuari-ext': { url: 'https://vuotnhanh.com/LL57', filename: 'Yuari-External.exe' },
        'fluxusz-ext': { url: 'https://vuotnhanh.com/ZXy3', filename: 'FluxusZ-External.exe' },
        'vexor-ext': { url: 'https://vuotnhanh.com/evzH', filename: 'Vexor-External.exe' },
        'worldclient-ext': { url: 'https://vuotnhanh.com/rlh8', filename: 'World-Client-External.exe' },
        'rift-ext': { url: 'https://vuotnhanh.com/gIoA', filename: 'Rift-External.exe' },
        'erbium-ext': { url: 'https://vuotnhanh.com/f7HF', filename: 'Erbium-External.exe' }
    };

    const TABS = ['mobile', 'pc', 'external', 'premium'];
    const THEME_CONFIG = { storageKey: 'theme', labels: { dark: 'Dark', light: 'Light' } };
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    // ============================================================
    // ĐẾM SỐ CARD CHO BADGE TRÊN TAB
    // ============================================================
    function updateTabCounts() {
        TABS.forEach((k) => {
            const grid = document.getElementById('grid-' + k);
            const badge = document.querySelector('[data-count="' + k + '"]');
            if (grid && badge) badge.textContent = grid.querySelectorAll('.card[data-executor]').length;
        });
    }

    // ============================================================
    // KHỞI TẠO
    // ============================================================
    document.addEventListener('DOMContentLoaded', () => {
        updateTabCounts();
        initTheme();
        initLoader();
        initTabs();
        initSearch();
        initDownloadButtons();
        initGamePassPopup();
        initGuide();
        initBackToTop();
        initReadingProgress();
        initTopProgress();
        initTimeAgo();
        initDiscordFloat();
        initCookie();
        initInfoModal();
        
        initEscClose();
        initAboutCounters();
    });

    // ============================================================
    // 1. THEME
    // ============================================================
    function initTheme() {
        const toggle = document.getElementById('themeToggle');
        const label = document.querySelector('[data-role="theme-label"]');
        const current = document.documentElement.getAttribute('data-theme') || 'dark';
        if (label) label.textContent = THEME_CONFIG.labels[current];
        if (!toggle) return;

        toggle.addEventListener('click', () => {
            const now = document.documentElement.getAttribute('data-theme') || 'dark';
            const next = now === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', next);
            try { localStorage.setItem(THEME_CONFIG.storageKey, next); } catch (err) { /* bỏ qua */ }
            if (label) label.textContent = THEME_CONFIG.labels[next];
        });

        // Phím tắt Ctrl+Shift+L
        document.addEventListener('keydown', (ev) => {
            if (ev.ctrlKey && ev.shiftKey && (ev.key === 'L' || ev.key === 'l')) {
                ev.preventDefault();
                toggle.click();
            }
        });
    }

    // ============================================================
    // 2. LOADER (tiến trình giả 0 → 100)
    // ============================================================
    function initLoader() {
        const loader = document.getElementById('loader');
        const percentage = document.getElementById('percentage');
        const bar = document.getElementById('loaderBar');
        if (!loader || !percentage || !bar) { onLoaderDone(); return; }

        let progress = 0;
        const timer = setInterval(() => {
            progress = Math.min(100, progress + Math.random() * 15 + 5);
            percentage.textContent = Math.floor(progress) + '%';
            bar.style.width = progress + '%';
            if (progress >= 100) {
                clearInterval(timer);
                setTimeout(() => { loader.classList.add('hidden'); onLoaderDone(); }, 400);
            }
        }, 100);
    }

    function onLoaderDone() {
        applyMaintenanceMode();
    }

    // ============================================================
    // 3. TABS (mobile / pc / external / premium)
    // ============================================================
    function initTabs() {
        const btns = document.querySelectorAll('.tab-btn');
        const panels = {};
        TABS.forEach((k) => { panels[k] = document.getElementById('tab-' + k); });

        btns.forEach((btn) => {
            btn.addEventListener('click', () => {
                const target = btn.dataset.tab;
                if (!panels[target]) return;
                btns.forEach((b) => {
                    b.classList.toggle('active', b === btn);
                    b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
                });
                Object.keys(panels).forEach((k) => {
                    if (panels[k]) panels[k].classList.toggle('active', k === target);
                });

                // Xóa ô tìm kiếm khi đổi tab
                const input = document.getElementById('searchInput');
                if (input && input.value) {
                    input.value = '';
                    input.dispatchEvent(new Event('input'));
                }
            });
        });
    }

    // ============================================================
    // 4. SEARCH (lọc real-time)
    // ============================================================
    function initSearch() {
        const input = document.getElementById('searchInput');
        const clearBtn = document.getElementById('searchClear');
        const emptyMsg = document.getElementById('searchEmpty');
        if (!input) return;
        const cards = document.querySelectorAll('.card[data-executor]');

        const run = () => {
            const q = (input.value || '').toLowerCase().trim();
            let visibleInActive = 0;
            cards.forEach((card) => {
                const name = (card.dataset.name || '').toLowerCase();
                const key = (card.dataset.executor || '').toLowerCase();
                const match = !q || name.includes(q) || key.includes(q);
                card.classList.toggle('hidden', !match);
                if (match && card.closest('.tab-content.active')) visibleInActive++;
            });
            if (emptyMsg) emptyMsg.hidden = !q || visibleInActive > 0;
            if (clearBtn) clearBtn.hidden = !q;
        };

        input.addEventListener('input', run);
        if (clearBtn) clearBtn.addEventListener('click', () => { input.value = ''; run(); input.focus(); });
        run();
    }

    // ============================================================
    // 5. TRẠNG THÁI CARD: UPCOMING / BẢO TRÌ / ONLINE
    // ============================================================
    function applyMaintenanceMode() {
        document.querySelectorAll('.card[data-executor]').forEach((card) => {
            const key = card.dataset.executor;
            const btn = card.querySelector('[data-role="download"]');
            const badge = card.querySelector('[data-role="badge"]');
            const dot = card.querySelector('.dot');
            const statusText = card.querySelector('.status-text');
            if (!btn) return;

            const isUpcoming = Boolean(UPCOMING[key]);
            const isMaint = !isUpcoming && Boolean(MAINTENANCE_MODE[key]);
            const isPremium = card.classList.contains('card-premium');
            const disabled = isUpcoming || isMaint;

            card.classList.toggle('is-upcoming', isUpcoming);

            btn.classList.toggle('btn-maintenance', isMaint);
            btn.classList.toggle('btn-upcoming', isUpcoming);
            btn.disabled = disabled;
            btn.textContent = isUpcoming ? '⏳ Sắp ra mắt'
                : isMaint ? '⛔ Đang bảo trì'
                : (isPremium ? 'Mua ngay' : 'Download');

            if (badge) {
                badge.style.display = disabled ? 'inline-flex' : 'none';
                badge.classList.toggle('upcoming-badge', isUpcoming);
                badge.classList.toggle('maintenance-badge', !isUpcoming);
                badge.textContent = isUpcoming ? '⏳ Upcoming' : '🔧 Bảo trì';
            }
            if (dot) {
                dot.classList.toggle('upcoming-dot', isUpcoming);
                dot.classList.toggle('maintenance-dot', isMaint);
                dot.classList.toggle('online-dot', !disabled);
            }
            if (statusText) {
                statusText.textContent = isUpcoming ? 'Upcoming' : (isMaint ? 'Bảo trì' : 'Online');
            }
        });
    }

    // ============================================================
    // 6. DOWNLOAD
    // ============================================================
    function initDownloadButtons() {
        document.querySelectorAll('[data-role="download"]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const card = btn.closest('.card[data-executor]');
                const key = card && card.dataset.executor;
                if (!key) return;
                if (MAINTENANCE_MODE[key] || UPCOMING[key]) return; // bảo trì hoặc sắp ra mắt

                if (DOWNLOADS[key]) { handleDownload(key, btn); return; }

                const directUrl = btn.getAttribute('data-url');
                if (directUrl) {
                    window.open(directUrl, '_blank', 'noopener,noreferrer');
                    showToast('Đang mở liên kết...', 'success');
                }
            });
        });
    }

    async function handleDownload(key, btn) {
        const cfg = DOWNLOADS[key];
        if (!cfg) return;
        const originalText = btn.textContent;
        btn.disabled = true;

        // Đếm ngược 3 giây
        for (let i = 3; i > 0; i--) {
            btn.textContent = 'Chờ ' + i + 's...';
            await sleep(1000);
        }
        btn.textContent = 'Đang tải...';
        await sleep(500);

        const link = document.createElement('a');
        link.href = cfg.url;
        link.download = cfg.filename;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        document.body.appendChild(link);
        link.click();
        link.remove();

        btn.textContent = 'Tải thành công!';
        btn.style.background = 'var(--green)';
        btn.style.color = '#000';
        showToast('Đang tải file...', 'success');
        await sleep(2000);

        btn.textContent = originalText;
        btn.disabled = false;
        btn.style.background = '';
        btn.style.color = '';
    }

    // ============================================================
    // 7. TOAST
    // ============================================================
    function showToast(message, type) {
        const container = document.getElementById('toastContainer');
        if (!container) return;
        const toast = document.createElement('div');
        toast.className = 'toast ' + (type || 'info');
        toast.textContent = message;
        container.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    }

    // ============================================================
    // 8. POPUP QUẢNG CÁO (đổi ảnh mỗi 2.5s, nhớ sessionStorage)
    // ============================================================
    function initGamePassPopup() {
        const IMAGES = [
            'https://i.postimg.cc/FkYFc3BN/Quang-cao-Game-Pass-Nhan-Doi-May-Man-(1).png',
            'https://i.postimg.cc/XXPYW1rF/Quang-cao-Game-Pass-Nhan-Doi-May-Man-(2).png'
        ];
        const SWAP_MS = 2500;
        const SHOW_AFTER_MS = 1000;

        const nen = document.getElementById('qcNen');
        const anh = document.getElementById('qcAnh');
        const close = document.getElementById('qcDong');
        if (!nen || !anh || !close) return;

        let timer = null;
        let idx = 0;
        let closed = false;
        try { closed = sessionStorage.getItem('daDongQC') === '1'; } catch (e) { /* bỏ qua */ }

        IMAGES.forEach((u) => { const im = new Image(); im.src = u; });

        const dong = () => {
            nen.classList.remove('hien');
            nen.setAttribute('aria-hidden', 'true');
            clearInterval(timer);
            timer = null;
            try { sessionStorage.setItem('daDongQC', '1'); } catch (e) { /* bỏ qua */ }
        };

        if (!closed) {
            setTimeout(() => {
                anh.src = IMAGES[0];
                nen.classList.add('hien');
                nen.setAttribute('aria-hidden', 'false');
                timer = setInterval(() => { idx = (idx + 1) % IMAGES.length; anh.src = IMAGES[idx]; }, SWAP_MS);
            }, SHOW_AFTER_MS);
        }

        close.addEventListener('click', dong);
        nen.addEventListener('click', (e) => { if (e.target === nen) dong(); });
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && nen.classList.contains('hien')) dong();
        });
    }

    // ============================================================
    // 9. MODAL HƯỚNG DẪN
    // ============================================================
    function initGuide() {
        const overlay = document.getElementById('guideOverlay');
        if (!overlay) return;
        const close = () => { overlay.classList.remove('show'); overlay.setAttribute('aria-hidden', 'true'); };
        const open = () => { overlay.classList.add('show'); overlay.setAttribute('aria-hidden', 'false'); };

        document.querySelectorAll('#guideOpen').forEach((b) => b.addEventListener('click', open));
        document.getElementById('guideClose').addEventListener('click', close);
        document.getElementById('guideOk').addEventListener('click', close);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });

        // Tabs Mobile / PC trong modal
        const tabs = document.querySelectorAll('.guide-tab');
        const contents = { mobile: document.getElementById('guide-mobile'), pc: document.getElementById('guide-pc') };
        tabs.forEach((tab) => {
            tab.addEventListener('click', () => {
                tabs.forEach((t) => {
                    t.classList.toggle('active', t === tab);
                    t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
                });
                Object.keys(contents).forEach((k) => contents[k].classList.toggle('active', k === tab.dataset.guideTab));
            });
        });

        // FAQ toggle
        const faqToggle = document.getElementById('faqToggle');
        if (faqToggle) {
            faqToggle.addEventListener('click', () => {
                const expanded = faqToggle.getAttribute('aria-expanded') === 'true';
                faqToggle.setAttribute('aria-expanded', String(!expanded));
            });
        }
    }

    // Đóng modal bằng phím ESC
    function initEscClose() {
        document.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape') return;
            ['guideOverlay', 'infoOverlay'].forEach((id) => {
                const el = document.getElementById(id);
                if (el) { el.classList.remove('show'); el.setAttribute('aria-hidden', 'true'); }
            });
        });
    }

    // ============================================================
    // 10. BACK TO TOP & TIẾN TRÌNH
    // ============================================================
    function initBackToTop() {
        const btn = document.getElementById('backToTop');
        if (btn) btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
    }

    function initReadingProgress() {
        const fill = document.getElementById('readingProgressFill');
        const backTop = document.getElementById('backToTop');
        window.addEventListener('scroll', () => {
            const top = window.scrollY;
            const height = document.documentElement.scrollHeight - window.innerHeight;
            if (fill) fill.style.width = (height > 0 ? (top / height) * 100 : 0) + '%';
            if (backTop) backTop.classList.toggle('show', top > 400);
        }, { passive: true });
    }

    function initTopProgress() {
        const fill = document.getElementById('topProgressFill');
        if (!fill) return;
        let p = 0;
        const timer = setInterval(() => {
            p += Math.max(5, Math.random() * 20);
            if (p >= 100) {
                fill.style.width = '100%';
                clearInterval(timer);
                setTimeout(() => { fill.style.opacity = '0'; }, 500);
            } else {
                fill.style.width = p + '%';
            }
        }, 100);
    }

    // ============================================================
    // 11. NGÀY CẬP NHẬT (dd/mm/yyyy)
    // ============================================================
    function initTimeAgo() {
        document.querySelectorAll('.card[data-updated]').forEach((card) => {
            const textEl = card.querySelector('.updated-text');
            const parts = (card.dataset.updated || '').split('-');
            if (!textEl || parts.length !== 3) return;
            textEl.textContent = 'Cập nhật: ' + parts[2] + '/' + parts[1] + '/' + parts[0];
        });
    }

    // ============================================================
    // 12. DISCORD FLOAT (body.modal-open khi có modal mở)
    // ============================================================
    function initDiscordFloat() {
        const ids = ['guideOverlay', 'infoOverlay'];
        const update = () => {
            const anyOpen = ids.some((id) => {
                const el = document.getElementById(id);
                return el && el.classList.contains('show');
            });
            document.body.classList.toggle('modal-open', anyOpen);
        };
        ids.forEach((id) => {
            const el = document.getElementById(id);
            if (el) new MutationObserver(update).observe(el, { attributes: true, attributeFilter: ['class'] });
        });
    }

    // ============================================================
    // 13. COOKIE BANNER
    // ============================================================
    function initCookie() {
        const banner = document.getElementById('cookieBanner');
        if (!banner) return;
        let accepted = null;
        try { accepted = localStorage.getItem('cookie_accepted'); } catch (e) { /* bỏ qua */ }
        if (accepted === null) setTimeout(() => { banner.hidden = false; }, 2000);

        const save = (val) => {
            try { localStorage.setItem('cookie_accepted', val); } catch (e) { /* bỏ qua */ }
            banner.hidden = true;
        };
        document.getElementById('cookieAccept').addEventListener('click', () => save('1'));
        document.getElementById('cookieDecline').addEventListener('click', () => save('0'));
    }

    // ============================================================
    // 14. MODAL THÔNG TIN (About / Terms / Privacy / Legal / Contact)
    // ============================================================
    function initInfoModal() {
        const overlay = document.getElementById('infoOverlay');
        if (!overlay) return;
        const INFO = {
            about: '<p>Phuc03 Executor Hub là trang tổng hợp liên kết Executor/Client Roblox cho Mobile, PC, External và Premium.</p>',
            terms: '<p>Sử dụng executor có thể vi phạm Điều khoản dịch vụ của Roblox. Người dùng tự chịu hoàn toàn trách nhiệm và rủi ro.</p>',
            privacy: '<p>Trang dùng localStorage/sessionStorage để ghi nhớ theme, trạng thái popup, cookie và thời điểm bạn tải gần nhất. Trang dùng Vercel Web Analytics để thống kê lượt truy cập ở dạng tổng hợp. Khi bạn bấm Download, hệ thống cộng 1 vào bộ đếm lượt tải của executor đó; để chống đếm trùng, trang chỉ lưu bản băm (không đảo ngược được) của địa chỉ IP trong tối đa 1 giờ rồi tự xóa. Trang không yêu cầu và không lưu tên, email hay tài khoản của bạn.</p>',
            legal: '<p>Trang web không liên kết với Roblox Corporation. Mọi phần mềm thuộc quyền của nhà phát triển tương ứng.</p>',
            contact: '<p>Liên hệ qua Discord: <a href="https://discord.gg/GrTCy2DHEX" target="_blank" rel="noopener noreferrer">discord.gg/GrTCy2DHEX</a></p>'
        };
        const close = () => { overlay.classList.remove('show'); overlay.setAttribute('aria-hidden', 'true'); };

        document.querySelectorAll('[data-info]').forEach((btn) => {
            btn.addEventListener('click', () => {
                document.getElementById('infoTitle').textContent = btn.textContent;
                document.getElementById('infoBody').innerHTML = INFO[btn.dataset.info] || '<p>Đang cập nhật...</p>';
                overlay.classList.add('show');
                overlay.setAttribute('aria-hidden', 'false');
            });
        });
        document.getElementById('infoClose').addEventListener('click', close);
        overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    }

    // ============================================================
    // 15. HIỆU ỨNG NGHIÊNG 3D (desktop, tôn trọng reduced-motion)
    // ============================================================
    function init3DTilt() {
        if (window.matchMedia('(max-width: 900px)').matches) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        document.addEventListener('mousemove', (e) => {
            const card = e.target.closest && e.target.closest('.card[data-executor]');
            if (!card) return;
            const r = card.getBoundingClientRect();
            const x = e.clientX - r.left - r.width / 2;
            const y = e.clientY - r.top - r.height / 2;
            card.style.transform = 'perspective(1000px) rotateX(' + (-y / 30) + 'deg) rotateY(' + (x / 30) + 'deg) translateY(-4px)';
        });
        document.addEventListener('mouseout', (e) => {
            const card = e.target.closest && e.target.closest('.card[data-executor]');
            if (card && !card.contains(e.relatedTarget)) card.style.transform = '';
        });
    }

    // ============================================================
    // 16. ABOUT US: đếm số tăng dần khi cuộn tới
    // ============================================================
    function initAboutCounters() {
        const els = document.querySelectorAll('[data-count-to]');
        if (!els.length) return;
        const fmt = (n, suffix) => n.toLocaleString('vi-VN') + (suffix || '');
        const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const animate = (el) => {
            const target = Number(el.dataset.countTo) || 0;
            const suffix = el.dataset.suffix || '';
            if (reduce) { el.textContent = fmt(target, suffix); return; }
            const dur = 1500;
            const start = performance.now();
            const step = (now) => {
                const p = Math.min(1, (now - start) / dur);
                const eased = 1 - Math.pow(1 - p, 3);
                el.textContent = fmt(Math.round(target * eased), suffix);
                if (p < 1) requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
        };

        if (!('IntersectionObserver' in window)) { els.forEach((el) => { el.textContent = fmt(Number(el.dataset.countTo), el.dataset.suffix); }); return; }
        const io = new IntersectionObserver((entries) => {
            entries.forEach((en) => {
                if (en.isIntersecting) { animate(en.target); io.unobserve(en.target); }
            });
        }, { threshold: 0.4 });
        els.forEach((el) => io.observe(el));
    }

    // ============================================================
    // XỬ LÝ LỖI TOÀN CỤC (không để loader kẹt)
    // ============================================================
    window.addEventListener('error', () => {
        const loader = document.getElementById('loader');
        if (loader) loader.classList.add('hidden');
    });
})();

/* Tìm kiếm nâng cấp. Dán toàn bộ vào CUỐI file script.js */
(function () {
  var old = document.getElementById('searchInput'), oldClear = document.getElementById('searchClear');
  if (!old || !oldClear) return;
  // nhân bản để gỡ các sự kiện tìm kiếm cũ
  var input = old.cloneNode(true), clear = oldClear.cloneNode(true);
  input.id = 'sxInput';   // đổi id để script cũ không lọc hay xóa ô này nữa
  old.replaceWith(input); oldClear.replaceWith(clear);
  var empty = document.getElementById('searchEmpty');
  var tabs = [].slice.call(document.querySelectorAll('.tab-btn'));

  var css = document.createElement('style');
  css.textContent = '.sx-hide{display:none!important}.sx-chips{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:10px}' +
    '.sx-chips button{font:inherit;font-size:.85rem;padding:5px 14px;border-radius:999px;border:1px solid rgba(127,127,127,.4);background:none;color:inherit;cursor:pointer}' +
    '.sx-chips button[aria-pressed=true]{background:rgba(127,127,127,.3);font-weight:700}.sx-info{text-align:center;font-size:.85rem;opacity:.7;margin:8px 0 0}';
  document.head.appendChild(css);

  var chips = document.createElement('div'), info = document.createElement('p');
  chips.className = 'sx-chips'; info.className = 'sx-info'; info.setAttribute('aria-live', 'polite');
  ['Keyless', 'Key', 'External', 'Premium'].forEach(function (t) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', 'false');
    b.onclick = function () {
      input.value = input.value.trim().toLowerCase() === t.toLowerCase() ? '' : t;
      run();
    };
    chips.appendChild(b);
  });
  input.closest('.search-box').after(chips, info);

  // bỏ dấu tiếng Việt, chữ thường
  function norm(s) {
    return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  }
  // sai tối đa 1 ký tự (thiếu, thừa, nhầm)
  function near(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false;
    var i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
  }

  var cards = [].map.call(document.querySelectorAll('.tab-content .card'), function (el) {
    var tab = el.closest('.tab-content').id.replace('tab-', '');
    var name = norm(el.dataset.name || '');
    var desc = el.querySelector('p') ? el.querySelector('p').textContent : '';
    var text = norm([el.dataset.name, el.querySelector('h2').textContent, desc, tab].join(' '));
    return { el: el, tab: tab, compact: name.replace(/[^a-z0-9]/g, ''), words: text.split(/[^a-z0-9]+/).filter(Boolean) };
  });
  var totals = {};
  cards.forEach(function (c) { totals[c.tab] = (totals[c.tab] || 0) + 1; });

  function match(card, term) {
    if (term === 'key') return card.words.indexOf('key') > -1;   // không lẫn với keyless
    if (card.compact.indexOf(term) > -1) return true;
    return card.words.some(function (w) {
      return w.indexOf(term) === 0 || (term.length >= 4 && near(term, w));
    });
  }

  function run() {
    var q = norm(input.value.trim()), terms = q.split(/\s+/).filter(Boolean), count = {}, total = 0;
    cards.forEach(function (c) {
      var ok = terms.every(function (t) { return match(c, t); });
      c.el.classList.toggle('sx-hide', !ok);
      if (ok) { count[c.tab] = (count[c.tab] || 0) + 1; total++; }
    });
    tabs.forEach(function (t) { t.querySelector('.tab-badge').textContent = q ? count[t.dataset.tab] || 0 : totals[t.dataset.tab]; });
    // tab đang mở không có kết quả thì tự chuyển sang tab có
    var active = document.querySelector('.tab-btn.active');
    if (q && total && active && !count[active.dataset.tab]) {
      tabs.filter(function (t) { return count[t.dataset.tab]; })[0].click();
    }
    [].forEach.call(chips.children, function (b) { b.setAttribute('aria-pressed', String(norm(b.textContent) === q)); });
    clear.hidden = !q;
    if (empty) empty.hidden = !q || total > 0;
    info.textContent = q && total ? 'Tìm thấy ' + total + ' kết quả' : '';
  }

  input.addEventListener('input', run);
  clear.addEventListener('click', function () { input.value = ''; run(); input.focus(); });
  input.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { input.value = ''; run(); }
    if (e.key === 'Enter') {
      var first = document.querySelector('.tab-content.active .card:not(.sx-hide)');
      if (first) { input.blur(); first.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); input.focus(); }
  });
  run();
})();

/* Executor tiêu biểu. Dán vào CUỐI file script.js */
(function () {
  // CHỈ CẦN SỬA DÒNG NÀY: ghi giá trị data-executor của card
  var FEATURED = ['client', 'umi', 'real', 'madium', 'sillicate'];

  var wrap = document.querySelector('.search-wrap');
  if (!wrap) return;
  var css = document.createElement('style');
  css.textContent = '.ft{max-width:700px;margin:18px auto;padding:0 16px;text-align:center}.ft h2{font-size:1.1rem;margin:0 0 10px}' +
    '.ft div{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}' +
    '.ft button{display:flex;align-items:center;gap:8px;font:inherit;font-weight:700;color:inherit;cursor:pointer;padding:10px 16px;border-radius:14px;border:1px solid #d9944a;background:rgba(217,148,74,.12)}' +
    '.ft img{border-radius:8px}.ft-flash{outline:3px solid #d9944a;outline-offset:3px}';
  document.head.appendChild(css);

  var box = document.createElement('section'), list = document.createElement('div');
  box.className = 'ft';
  box.innerHTML = '<h2>⭐ Nổi bật</h2>';
  FEATURED.forEach(function (key) {
    var card = document.querySelector('.card[data-executor="' + key + '"]');
    if (!card) return;
    var b = document.createElement('button'), img = card.querySelector('.executor-logo').cloneNode();
    b.type = 'button';
    img.alt = '';
    b.append(img, card.dataset.name);
    b.onclick = function () {
      var clear = document.getElementById('searchClear');
      if (clear && !clear.hidden) clear.click();   // đang tìm kiếm thì xóa trước
      var tab = card.closest('.tab-content').id.replace('tab-', '');
      document.querySelector('.tab-btn[data-tab="' + tab + '"]').click();
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      card.classList.add('ft-flash');
      setTimeout(function () { card.classList.remove('ft-flash'); }, 2000);
    };
    list.appendChild(b);
  });
  box.appendChild(list);
  wrap.after(box);
})();
