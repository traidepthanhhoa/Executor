/* ==========================================================
   API ĐẾM LƯỢT TẢI  —  /api/downloads   (Vercel Serverless Function)

   GET  /api/downloads        -> { ok, counts: { client: 12, solara: 5, ... }, total }
   POST /api/downloads        -> body { "key": "client" }  => +1 lượt tải

   Lưu trữ: Upstash Redis (tạo trong Vercel -> Storage -> Upstash Redis).
   Biến môi trường (Vercel tự thêm khi bạn connect database):
       KV_REST_API_URL + KV_REST_API_TOKEN
       hoặc UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN

   Chống spam: mỗi (người dùng + executor) chỉ tính 1 lượt / 1 giờ.
   Chỉ lưu BĂM của IP (SHA-256, không đảo ngược) trong khóa tự hết hạn sau 1 giờ.
   ========================================================== */
const crypto = require('crypto');

const HASH_KEY = 'dl:counts';
const LOCK_SECONDS = 3600;

/* Danh sách key hợp lệ = khớp với DOWNLOADS trong script.js */
const ALLOWED = new Set([
    'client', 'D32', 'fluxusmobile', 'nx', 'pc', 'px', 'pv', 'solara', 'xeno', 'umi', 'volcano',
    'nam', 'nexomia', 'supq', 'zynova', 'saiko', 'vortex', 'yubx', 'codex', 'DJxHax', 'Athena',
    'rosemary', 'fluxus', 'bytebreaker', 'arctic', 'silicate', 'worldclient', 'aevix', 'yuari',
    'luna', 'madius', 'emberly', 'fluxusz', 'crescent', 'lunar', 'xinject', 'bunni', 'moon',
    'yuari-ext', 'fluxusz-ext', 'vexor-ext', 'worldclient-ext', 'rift-ext', 'erbium-ext'
]);

function config() {
    return {
        url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
        token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
    };
}

async function redis(command) {
    const { url, token } = config();
    const res = await fetch(url, {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify(command)
    });
    const data = await res.json();
    if (!res.ok || data.error) throw new Error(data.error || 'Redis HTTP ' + res.status);
    return data.result;
}

async function getCounts() {
    const raw = await redis(['HGETALL', HASH_KEY]);
    const out = {};
    if (Array.isArray(raw)) {
        for (let i = 0; i < raw.length; i += 2) out[raw[i]] = parseInt(raw[i + 1], 10) || 0;
    } else if (raw && typeof raw === 'object') {
        Object.keys(raw).forEach((k) => { out[k] = parseInt(raw[k], 10) || 0; });
    }
    return out;
}

function totalOf(counts) {
    return Object.keys(counts).reduce((sum, k) => sum + counts[k], 0);
}

function clientIp(req) {
    const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    return fwd || (req.socket && req.socket.remoteAddress) || 'unknown';
}

function readBody(req) {
    let b = req.body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
    return b && typeof b === 'object' ? b : {};
}

module.exports = async function handler(req, res) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    const { url, token } = config();
    if (!url || !token) {
        res.setHeader('Cache-Control', 'no-store');
        return res.status(503).json({ ok: false, error: 'not_configured' });
    }

    try {
        if (req.method === 'GET') {
            const counts = await getCounts();
            res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=60');
            return res.status(200).json({ ok: true, counts, total: totalOf(counts) });
        }

        if (req.method === 'POST') {
            res.setHeader('Cache-Control', 'no-store');
            const key = String(readBody(req).key || '');
            if (!ALLOWED.has(key)) return res.status(400).json({ ok: false, error: 'invalid_key' });

            const who = crypto
                .createHash('sha256')
                .update(clientIp(req) + '|' + key + '|phuc03')
                .digest('hex')
                .slice(0, 24);

            // SET NX: chỉ thành công nếu 1 giờ qua chưa tính lượt nào của người này
            const locked = await redis(['SET', 'dl:lock:' + key + ':' + who, '1', 'NX', 'EX', String(LOCK_SECONDS)]);
            const counted = locked === 'OK';
            if (counted) await redis(['HINCRBY', HASH_KEY, key, '1']);

            const counts = await getCounts();
            return res.status(200).json({ ok: true, counted, counts, total: totalOf(counts) });
        }

        res.setHeader('Allow', 'GET, POST');
        return res.status(405).json({ ok: false, error: 'method_not_allowed' });
    } catch (err) {
        res.setHeader('Cache-Control', 'no-store');
        return res.status(500).json({ ok: false, error: 'server_error' });
    }
};
