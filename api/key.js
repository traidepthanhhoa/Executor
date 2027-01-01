// file: api/key.js
const crypto = require('crypto');
const LINKS = require('./_links');

/* ================= Biến môi trường ================= */
const KV_URL = process.env.PREMIUM_KEY_KV_REST_API_URL;
const KV_TOKEN = process.env.PREMIUM_KEY_KV_REST_API_TOKEN;
const WEBHOOK = process.env.DISCORD_WEBHOOK_URL || '';
const WEBHOOK_SEC = process.env.DISCORD_WEBHOOK_SECURITY || WEBHOOK;
const PING = process.env.DISCORD_PING || '';
const APP_BASE_URL = (process.env.APP_BASE_URL || '').replace(/\/$/, '');
const ADMIN_SECRET = (process.env.ADMIN_SECRET || '').trim();
const NOTIFY_SECRET = process.env.NOTIFY_SECRET || '';
const VERIFY_SECRET = process.env.VERIFY_SECRET || ADMIN_SECRET || 'phuc03-verify';
const TURNSTILE_SECRET = (process.env.TURNSTILE_SECRET || '').trim();
// Hostname được phép giải Turnstile (phân tách bằng dấu phẩy nếu đặt biến môi trường)
const TURNSTILE_HOSTNAMES = (process.env.TURNSTILE_HOSTNAMES || 'phuc03.xyz,www.phuc03.xyz')
  .split(',').map(h => h.trim().toLowerCase()).filter(Boolean);
const CRON_SECRET = (process.env.CRON_SECRET || ADMIN_SECRET).trim();
const CAPTCHA_OFF = ['1', 'true', 'on', 'yes'].includes(String(process.env.CAPTCHA_OFF || '').toLowerCase());
const FUZZY_ON = process.env.HWID_FUZZY !== '0';
const SESSION_TTL = 8 * 3600 * 1000;
const WARN_WITHIN = 2 * 864e5;
const CAPTCHA_TTL = 600;
const CAPTCHA_TRIES = 5;

/* ============ Ký tự đặc biệt tạo bằng mã ============ */
const BT = String.fromCharCode(96);
const FENCE = BT + BT + BT;
const codeStr = v => BT + v + BT;

/* ================= Hằng số & tiện ích ================= */
const COLOR = { wait: 0xffd54a, ok: 0x3ddc84, err: 0xff5a5a, info: 0x8fc0ff };
const PLANS = { 1: 3000, 3: 6000, 7: 10000, 15: 24000, 30: 35500 };
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const hmac = (secret, s) => crypto.createHmac('sha256', String(secret)).update(String(s)).digest('hex');
const b64 = s => Buffer.from(String(s)).toString('base64url');
const unb64 = s => Buffer.from(String(s), 'base64url').toString('utf8');

function eq(a, b) {
  a = String(a == null ? '' : a); b = String(b == null ? '' : b);
  if (a.length !== b.length) return false;
  try { return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b)); } catch (_) { return false; }
}

const normKey     = v => String(v || '').trim().toUpperCase();
const normDev     = v => String(v || '').trim().slice(0, 64);
const normHwid    = v => String(v || '').trim().toUpperCase().slice(0, 64);
const normContact = v => String(v || '').trim().slice(0, 32);
const maskKey     = k => (!k ? '' : k.slice(0, 8) + '…' + k.slice(-4));
const money       = n => Number(n || 0).toLocaleString('vi-VN') + 'đ';
const newKey      = () => 'P03-' + crypto.randomBytes(8).toString('hex').toUpperCase();
const ipOf        = req => String((req && req.headers && req.headers['x-forwarded-for']) || '').split(',')[0].trim() || 'unknown';

function baseUrl(req) {
  if (APP_BASE_URL) return APP_BASE_URL;
  const h = (req && req.headers) || {};
  const host  = String(h['x-forwarded-host'] || h.host || '').split(',')[0].trim();
  const proto = String(h['x-forwarded-proto'] || 'https').split(',')[0].trim();
  return host ? proto + '://' + host : '';
}

function parseBody(req) {
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (_) { return null; } }
  return b && typeof b === 'object' ? b : null;
}

function cookies(req) {
  const out = {};
  String((req && req.headers && req.headers.cookie) || '').split(';').forEach(p => {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

function makeSession() {
  const raw = b64(JSON.stringify({ exp: Date.now() + SESSION_TTL }));
  return raw + '.' + hmac(ADMIN_SECRET + ':sess', raw);
}

function getSession(req) {
  if (!ADMIN_SECRET) return null;
  const raw = cookies(req)['p03adm'];
  if (!raw) return null;
  const i = raw.lastIndexOf('.');
  if (i < 0) return null;
  const p = raw.slice(0, i), sig = raw.slice(i + 1);
  if (!eq(hmac(ADMIN_SECRET + ':sess', p), sig)) return null;
  try { const o = JSON.parse(unb64(p)); return o && o.exp > Date.now() ? o : null; } catch (_) { return null; }
}

/* Fuzzy HWID: khớp theo từng thành phần, cần >= 75% */
function hwidMatch(stored, given, device) {
  const s = String(stored || '').toUpperCase();
  const g = String(given || '').toUpperCase();
  const d = String(device || '');
  if (!s || !g) return false;
  if (g === s) return true;
  if (d && d.toUpperCase() === s) return true;
  if (!FUZZY_ON) return false;
  const a = s.split('-').filter(Boolean);
  const setB = new Set(g.split('-').filter(Boolean));
  if (!a.length || !setB.size) return false;
  let same = 0;
  for (const p of a) if (setB.has(p)) same++;
  const need = Math.max(2, Math.ceil(a.length * 0.75));
  return same >= need && same > 1;
}

/* Nhận captcha theo mọi kiểu frontend có thể gửi */
function parseCaptcha(body) {
  const c = body.captcha;
  let id = body.captchaId || body.capId || body.cap_id || body.challengeId || body.challenge_id || body.cid || '';
  let ans = body.captchaAnswer ?? body.captcha_answer ?? body.captcha_ans ?? body.capAns ?? body.captchaCode ?? body.answer ?? body.ans ?? null;

  if (c && typeof c === 'object') {
    id = c.id || c.cid || c.challengeId || id;
    ans = (c.ans ?? c.answer ?? c.value ?? c.code ?? ans);
  } else if (typeof c === 'string') {
    const s = c.trim();
    if (s.includes(':')) {
      const p = s.split(':');
      id = p[0] || id;
      ans = p[1] ?? ans;
    } else if (s.includes('=')) {
      const m = s.match(/id=([^&]+)/i), n = s.match(/ans(?:wer)?=([^&]+)/i);
      if (m) id = m[1];
      if (n) ans = n[1];
    } else if (ans == null || ans === '') {
      ans = s;
    }
  } else if (typeof c === 'number') {
    ans = c;
  }
  return { id: String(id || '').trim(), ans: String(ans == null ? '' : ans).trim() };
}

/* ================= Cloudflare Turnstile ================= */
async function checkTurnstile(token, action = 'order') {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: TURNSTILE_SECRET, response: token })
  });
  const j = await r.json();
  const ok = j.success === true && j.action === action && TURNSTILE_HOSTNAMES.includes(String(j.hostname || '').toLowerCase());
  if (!ok) console.warn('TURNSTILE_REJECT:', j.action, j.hostname, j['error-codes']);
  return ok;
}

/* ================= Discord webhook ================= */
async function notify(req, title, lines = [], opts = {}) {
  const wh = opts.webhook || WEBHOOK;
  if (!wh) return;
  const color = opts.color || COLOR.info;
  const button = opts.button || '';
  const base = baseUrl(req);
  const url = base ? base + '/admin.html' : '';
  const desc = lines.filter(Boolean).join('\n').slice(0, 4000);
  const payload = {
    username: 'Phuc03 Bot',
    content: PING || undefined,
    allowed_mentions: PING ? { parse: ['roles', 'users'] } : { parse: [] },
    embeds: [{
      title: String(title).slice(0, 250),
      url: url || undefined,
      description: desc || undefined,
      color,
      timestamp: new Date().toISOString(),
      footer: { text: 'Phuc03 Premium' }
    }]
  };
  if (button && url) payload.components = [{ type: 1, components: [{ type: 2, style: 5, label: button, url }] }];
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 2500);
  try {
    await fetch(wh, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal });
  } catch (_) { }
  finally { clearTimeout(t); }
}

function secNotify(req, title, lines = []) {
  return notify(req, title, lines, { webhook: WEBHOOK_SEC, color: COLOR.err, button: 'Mở trang admin' });
}

async function postBackup(req, jsonStr) {
  if (!WEBHOOK) return;
  const fd = new FormData();
  const payload = {
    username: 'Phuc03 Bot',
    allowed_mentions: { parse: [] },
    embeds: [{
      title: '💾 Backup key · ' + new Date().toLocaleString('vi-VN'),
      color: COLOR.info,
      description: 'File JSON đính kèm: toàn bộ key hiện có. Hãy tải về và cất giữ an toàn.',
      timestamp: new Date().toISOString()
    }]
  };
  fd.append('payload_json', JSON.stringify(payload));
  fd.append('files[0]', new Blob([jsonStr], { type: 'application/json' }), 'keys-backup.json');
  try { await fetch(WEBHOOK, { method: 'POST', body: fd }); } catch (_) { }
}

/* ================= Upstash Redis ================= */
async function db(...cmd) {
  if (!KV_URL || !KV_TOKEN) throw new Error('Thiếu biến KV trên server');
  const r = await fetch(KV_URL, { method: 'POST', headers: { Authorization: 'Bearer ' + KV_TOKEN }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

async function hitLimit(name, limit, windowSec) {
  const k = 'rl:' + name;
  const n = await db('INCR', k);
  if (n === 1) await db('EXPIRE', k, windowSec);
  return n > limit;
}

async function audit(req, actor, act, detail) {
  const rec = { t: Date.now(), actor, act, detail: String(detail || '').slice(0, 200), ip: ipOf(req) };
  await db('LPUSH', 'audit', JSON.stringify(rec));
  await db('LTRIM', 'audit', 0, 199);
}

/* ================= Coupon: giữ lượt & chốt lượt (atomic) ================= */
// used = số đơn đã thanh toán. cpres:<CODE> = lượt đang giữ cho đơn chờ (hết hạn cùng đơn).
const LUA_RESERVE = `
local raw = redis.call('HGET', KEYS[1], ARGV[1])
if not raw then return 0 end
local c = cjson.decode(raw)
redis.call('ZREMRANGEBYSCORE', KEYS[2], '-inf', ARGV[2])
local max = tonumber(c.maxUses) or 0
if max > 0 and (tonumber(c.used) or 0) + redis.call('ZCARD', KEYS[2]) >= max then return 0 end
redis.call('ZADD', KEYS[2], ARGV[4], ARGV[3])
return 1`;

const LUA_COMMIT = `
redis.call('ZREM', KEYS[2], ARGV[2])
local raw = redis.call('HGET', KEYS[1], ARGV[1])
if not raw then return 0 end
local c = cjson.decode(raw)
c.used = (tonumber(c.used) or 0) + 1
redis.call('HSET', KEYS[1], ARGV[1], cjson.encode(c))
return 1`;

/* ================= Nghiệp vụ ================= */
async function notifyKey(req, k, info, title, color = COLOR.ok) {
  const exp = !info.exp ? 'Vĩnh viễn' : (info.exp > Date.now() ? new Date(info.exp).toLocaleString('vi-VN') : 'Đã hết hạn ' + new Date(info.exp).toLocaleString('vi-VN'));
  await notify(req, title, [
    '**Key:** ' + codeStr(k),
    '**Ghi chú:** ' + (info.note || '(không có)'),
    '**Liên hệ:** ' + (info.contact || '(không có)'),
    '**Hạn dùng:** ' + exp,
    '**HWID:** ' + (info.hwid || '(chưa kích hoạt)'),
    '**ID cũ:** ' + (info.device || '(không có)')
  ], { color, button: 'Mở trang admin' });
}

async function fulfill(code, order, req, source = 'auto') {
  if (!(await db('SET', 'lock:' + code, 1, 'NX', 'EX', 86400))) return false;
  order.key = newKey();
  const data = {
    note: code,
    contact: normContact(order.contact),
    exp: Date.now() + order.days * 864e5,
    device: normDev(order.device),
    hwid: normHwid(order.hwid),
    created: Date.now()
  };
  await db('HSET', 'keys', order.key, JSON.stringify(data));
  // Đơn tạo trước bản vá không có couponReserved (đã bị trừ lượt lúc tạo)
  if (order.coupon && order.couponReserved) {
    await db('EVAL', LUA_COMMIT, 2, 'coupons', 'cpres:' + order.coupon, order.coupon, code);
  }
  await db('SET', 'order:' + code, JSON.stringify(order), 'EX', 86400);
  await db('LPUSH', 'sales', JSON.stringify({ t: Date.now(), code, days: order.days, price: order.price || 0, contact: data.contact, coupon: order.coupon || '' }));
  await db('LTRIM', 'sales', 0, 1999);

  await notify(req, '✅ Đã cấp key · ' + code, [
    '**Nguồn:** ' + (source === 'admin' ? 'Admin duyệt tay' : (source === 'coupon' ? 'Mã 100% (miễn phí)' : 'ZaloPay tự khớp')),
    '**Gói:** ' + order.days + ' ngày — ' + money(order.price),
    '**Coupon:** ' + (order.coupon || '(không)'),
    '**Liên hệ:** ' + (data.contact || '(trống)'),
    '**Key:** ' + codeStr(order.key),
    '**HWID:** ' + (data.hwid || '(trống)'),
    '_Hãy chép key này gửi cho khách qua Zalo/liên hệ ở trên._'
  ], { color: COLOR.ok, button: 'Quản lý key' });

  return true;
}

async function runExpiry(req) {
  const a = await db('HGETALL', 'keys');
  const now = Date.now(), soon = [];
  for (let i = 0; i < a.length; i += 2) {
    const k = a[i];
    let info; try { info = JSON.parse(a[i + 1]); } catch (_) { continue; }
    if (info.exp && info.exp > now && info.exp - now <= WARN_WITHIN && !info.warned) {
      info.warned = 1;
      await db('HSET', 'keys', k, JSON.stringify(info));
      soon.push('**' + maskKey(k) + '** · còn ' + Math.ceil((info.exp - now) / 864e5) + ' ngày · liên hệ: ' + (info.contact || '(trống)'));
    }
  }
  if (soon.length) {
    await notify(req, '⏰ ' + soon.length + ' key sắp hết hạn (≤ 2 ngày)', soon.slice(0, 20), { color: COLOR.wait, button: 'Mở trang admin' });
  }
  return soon.length;
}

async function runBackup(req) {
  const a = await db('HGETALL', 'keys');
  const obj = { time: new Date().toISOString(), count: a.length / 2, keys: {} };
  for (let i = 0; i < a.length; i += 2) {
    try { obj.keys[a[i]] = JSON.parse(a[i + 1]); } catch (_) { }
  }
  const json = JSON.stringify(obj, null, 2);
  await db('SET', 'backup:last', json);
  await db('SET', 'backup:at', Date.now());
  await postBackup(req, json);
  return obj.count;
}

/* ================= Handler chính ================= */
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const send = (code, data) => res.status(code).json(data);
  let q;
  try { q = new URL(req.url, 'http://x').searchParams; } catch (_) { q = new URLSearchParams(''); }

  /* ---------- GET: cron, debug, health ---------- */
  if (req.method === 'GET') {
    // Link raw: /api/key?raw=<id> trả nội dung script dạng text để loadstring/HttpGet
    const rawId = q.get('raw');
    if (rawId) {
      try {
        if (await hitLimit('raw:' + ipOf(req), 120, 60)) return send(429, { error: 'Thử lại sau 1 phút' });
        const r = JSON.parse((await db('HGET', 'scripts', rawId)) || 'null');
        if (!r || !r.content || (r.status !== 'published' && !getSession(req))) return send(404, { error: 'Không thấy script' });
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.statusCode = 200;
        return res.end(r.content);
      } catch (e) { console.error('SCRIPT_RAW_ERROR:', e && e.message); return send(500, { error: 'Lỗi máy chủ' }); }
    }
    const imgId = q.get('img');
    if (imgId) {
      try {
        if (await hitLimit('img:' + ipOf(req), 300, 60)) return send(429, { error: 'Thử lại sau 1 phút' });
        const r = JSON.parse((await db('HGET', 'scripts', imgId)) || 'null');
        const allowed = r && r.img && ((r.status === 'published' && r.imgPublic) || getSession(req));
        const m = allowed && String((await db('GET', 'scimg:' + imgId)) || '').match(/^data:(image\/\w+);base64,(.+)$/);
        if (!m) return send(404, { error: 'Không thấy ảnh' });
        res.setHeader('Content-Type', m[1]);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.statusCode = 200;
        return res.end(Buffer.from(m[2], 'base64'));
      } catch (e) { console.error('SCRIPT_IMG_ERROR:', e && e.message); return send(500, { error: 'Lỗi máy chủ' }); }
    }
    if (q.get('task')) {
      const auth = String(req.headers.authorization || '');
      const tok = auth.startsWith('Bearer ') ? auth.slice(7).trim() : String(req.headers['x-cron-secret'] || q.get('secret') || '').trim();
      if (!CRON_SECRET || !eq(tok, CRON_SECRET)) return send(401, { error: 'Sai cron secret' });
      try {
        const task = q.get('task');
        const out = {};
        if (task === 'expiry' || task === 'all') out.warned = await runExpiry(req);
        if (task === 'backup' || task === 'all') out.backedUp = await runBackup(req);
        return send(200, { ok: true, task, ...out });
      } catch (e) { console.error('KEY_CRON_ERROR:', e && e.message); return send(500, { error: 'Lỗi máy chủ' }); }
    }
    if (q.get('debug') === '1' && getSession(req)) {
      return send(200, {
        ok: true, node: process.version, time: Date.now(),
        env: {
          KV_URL: !!KV_URL, KV_TOKEN: !!KV_TOKEN, ADMIN_SECRET: !!ADMIN_SECRET,
          NOTIFY_SECRET: !!NOTIFY_SECRET, DISCORD_WEBHOOK_URL: !!WEBHOOK,
          DISCORD_WEBHOOK_SECURITY: !!process.env.DISCORD_WEBHOOK_SECURITY,
          DISCORD_PING: !!PING, APP_BASE_URL: !!APP_BASE_URL, CRON_SECRET: !!CRON_SECRET,
          TURNSTILE_SECRET: !!TURNSTILE_SECRET,
          VERIFY_SECRET: !!process.env.VERIFY_SECRET, CAPTCHA_OFF: CAPTCHA_OFF, HWID_FUZZY: FUZZY_ON
        }
      });
    }
    return send(200, { ok: true, service: 'key-api', time: Date.now() });
  }
  if (req.method !== 'POST') return send(405, { error: 'Sai phương thức' });

  try {
    /* ---------- Nhánh 1: thông báo chuyển khoản ZaloPay ---------- */
    const ns = req.headers['x-notify-secret'];
    if (ns !== undefined) {
      if (!NOTIFY_SECRET || !eq(ns, NOTIFY_SECRET)) return send(401, {});
      let raw = req.body;
      if (typeof raw !== 'string') raw = raw == null ? '' : JSON.stringify(raw);
      const text = String(raw).slice(0, 500).normalize('NFC');
      await db('LPUSH', 'log', text);
      await db('LTRIM', 'log', 0, 19);

      const code = (text.match(/P3[0-9A-F]{6}/i) || [''])[0].toUpperCase();
      const amounts = [...text.matchAll(/(\d[\d.,]*)\s*(?:đ|₫|vnd)/gi)].map(m => Number(m[1].replace(/\D/g, ''))).filter(Boolean);
      const order = code ? JSON.parse((await db('GET', 'order:' + code)) || 'null') : null;

      let done = false;
      if (order && /nhận|received|\+/i.test(text) && amounts.length && Math.min(...amounts) >= order.price) {
        done = await fulfill(code, order, req, 'auto');
      }
      const bodyBlock = FENCE + '\n' + text.slice(0, 900) + '\n' + FENCE;
      await notify(req, done ? '💰 Thanh toán khớp đơn ' + code + ' — đã tự cấp key' : (code ? '💰 Có thông báo CK cho ' + code + ' (chưa khớp điều kiện)' : '💰 Có thông báo chuyển khoản (không thấy mã đơn)'),
        [bodyBlock], { color: done ? COLOR.ok : COLOR.wait, button: 'Mở trang admin' });
      return send(200, {});
    }

    /* ---------- Nhánh 2: request JSON ---------- */
    const body = parseBody(req);
    if (!body) return send(400, { error: 'Body không hợp lệ' });
    const { action, key, device, hwid, secret, days, note } = body;
    const ip = ipOf(req);

    const PUBLIC_ACTIONS = ['check', 'order', 'status', 'lookup', 'challenge', 'gate'];
    if (PUBLIC_ACTIONS.includes(action)) {
      if (await hitLimit('pub:' + ip, 60, 60)) return send(429, { error: 'Thử lại sau 1 phút' });
    }

    /* ---------- gate: Turnstile khi mở web ---------- */
    if (action === 'gate') {
      if (!TURNSTILE_SECRET) return send(503, { error: 'Máy chủ chưa cấu hình xác minh' });
      return send(200, { ok: await checkTurnstile(body.turnstileToken, 'gate') });
    }

    const get  = async k => JSON.parse((await db('HGET', 'keys', k)) || 'null');
    const save = (k, v) => db('HSET', 'keys', k, JSON.stringify(v));

    /* ---------- challenge: câu hỏi captcha ---------- */
    if (action === 'challenge') {
      if (CAPTCHA_OFF) return send(200, { off: true, id: '', question: '', a: 0, b: 0 });
      const a = crypto.randomInt(1, 10), b = crypto.randomInt(1, 10);
      const id = crypto.randomBytes(8).toString('hex');
      await db('SET', 'captcha:' + id, JSON.stringify({ a: a + b, n: 0 }), 'EX', CAPTCHA_TTL);
      return send(200, { id, a, b, question: a + ' + ' + b, ttl: CAPTCHA_TTL });
    }

    /* ---------- check: kích hoạt key ---------- */
    if (action === 'check') {
      const k = normKey(key);
      if (!k) return send(400, { error: 'Thiếu key' });
      if (await hitLimit('chk:' + k, 30, 60)) return send(429, { error: 'Key thao tác quá nhanh' });
      const info = await get(k);
      if (!info) return send(403, { error: 'Key không tồn tại' });
      if (info.exp && Date.now() > info.exp) return send(403, { error: 'Key đã hết hạn' });

      const d = normDev(device), h = normHwid(hwid);
      if (!d && !h) return send(400, { error: 'Thiếu mã thiết bị' });

      if (info.hwid) {
        const ok = (h && hwidMatch(info.hwid, h, d)) || (d && info.device && d === info.device);
        if (!ok) {
          if (await db('SET', 'alert:dev:' + k, 1, 'NX', 'EX', 600)) {
            await secNotify(req, '⚠️ Có máy khác thử kích hoạt key', [
              '**Key:** ' + codeStr(maskKey(k)),
              '**HWID gửi lên:** ' + codeStr(h || '(trống)'),
              '**HWID đã gắn:** ' + codeStr(info.hwid),
              '**ID gửi lên:** ' + codeStr(d || '(trống)'),
              '**IP:** ' + ip
            ]);
          }
          return send(403, { error: 'Key đã dùng trên thiết bị khác' });
        }
        if (h && h !== info.hwid) { info.hwid = h; await save(k, info); }
      } else if (info.device) {
        if (d !== info.device && !(h && hwidMatch(info.device, h, d))) return send(403, { error: 'Key đã dùng trên thiết bị khác' });
        if (h) { info.hwid = h; await save(k, info); }
      } else {
        info.hwid = h || (/^HW-/i.test(d) ? d.toUpperCase() : '');
        info.device = d || h;
        await save(k, info);
      }

      const linkHash = sha(JSON.stringify(LINKS));
      const sigPayload = [k, h || info.hwid || '', String(info.exp || 0), linkHash].join('|');
      return send(200, { exp: info.exp, serverTime: Date.now(), links: LINKS, sig: hmac(VERIFY_SECRET, sigPayload), sigPayload });
    }

    /* ---------- order: tạo đơn ---------- */
    if (action === 'order') {
      if (await hitLimit('ord:' + ip, 5, 60)) return send(429, { error: 'Tạo đơn quá nhanh, thử lại sau 1 phút' });

      if (!CAPTCHA_OFF) {
        if (!TURNSTILE_SECRET) return send(503, { error: 'Máy chủ chưa cấu hình xác minh. Vui lòng liên hệ admin.' });
        if (!body.turnstileToken) return send(400, { error: 'Vui lòng xác minh trước khi tạo đơn.', code: 'CAPTCHA_MISSING', captcha: true });
        if (!(await checkTurnstile(body.turnstileToken))) {
          return send(400, { error: 'Xác minh thất bại, hãy thử lại.', code: 'CAPTCHA_WRONG', captcha: true });
        }
      }

      const { plan } = body;
      if (!has(PLANS, plan) || !device) return send(400, { error: 'Gói không hợp lệ' });

      const basePrice = PLANS[plan];
      let price = basePrice, couponCode = '', discount = 0;
      if (body.coupon) {
        const cc = String(body.coupon).trim().toUpperCase();
        const c = JSON.parse((await db('HGET', 'coupons', cc)) || 'null');
        if (!c || (c.exp && c.exp <= Date.now()) || (c.maxUses && (c.used || 0) >= c.maxUses)) {
          return send(400, { error: 'Mã giảm giá không hợp lệ hoặc đã hết', code: 'COUPON_INVALID' });
        }
        if (c.minPrice && basePrice < c.minPrice) {
          return send(400, { error: 'Mã này chỉ áp dụng cho đơn từ ' + money(c.minPrice), code: 'COUPON_INVALID' });
        }
        discount = c.percent ? Math.round(basePrice * c.percent / 100) : (c.fixed || 0);
        price = Math.max(0, basePrice - discount);
        couponCode = cc;
      }

      const code = 'P3' + crypto.randomBytes(3).toString('hex').toUpperCase();
      const token = crypto.randomBytes(16).toString('hex');
      const order = {
        days: Number(plan), price, basePrice, discount, coupon: couponCode, token,
        device: normDev(device), hwid: normHwid(hwid),
        contact: normContact(body.contact), key: ''
      };
      if (couponCode) {
        const now = Date.now();
        const got = await db('EVAL', LUA_RESERVE, 2, 'coupons', 'cpres:' + couponCode, couponCode, now, code, now + 86400000);
        if (!got) return send(400, { error: 'Mã giảm giá đã hết lượt', code: 'COUPON_INVALID' });
        order.couponReserved = true;
      }
      order.created = Date.now();
      await db('SET', 'order:' + code, JSON.stringify(order), 'EX', 86400);
      await db('LPUSH', 'orders', code);
      await db('LTRIM', 'orders', 0, 499);

      if (price === 0) {
        const ok = await fulfill(code, order, req, 'coupon');
        return send(200, { code, token, price: 0, key: order.key, free: true, ok });
      }

      await notify(req, '🟡 Đơn mới chờ chuyển khoản · ' + code, [
        '**Gói:** ' + order.days + ' ngày — ' + money(basePrice),
        couponCode ? '**Coupon:** ' + couponCode + ' (−' + money(discount) + ')' : '',
        '**Phải trả:** ' + money(price),
        '**Nội dung CK:** ' + codeStr(code),
        '**Liên hệ:** ' + (order.contact || '(trống)'),
        '**HWID khách:** ' + (order.hwid || '(trống)'),
        '**ID khách:** ' + (order.device || '(trống)'),
        '_Đơn tự hết hạn sau 24 giờ. Duyệt tay ở trang admin hoặc để ZaloPay tự khớp._'
      ], { color: COLOR.wait, button: 'Mở trang admin để duyệt' });

      return send(200, { code, token, price, basePrice, discount, coupon: couponCode });
    }

    /* ---------- status ---------- */
    if (action === 'status') {
      const c = String(body.code || '').trim().toUpperCase();
      const o = JSON.parse((await db('GET', 'order:' + c)) || 'null');
      if (!o || !eq(o.token, body.token || '')) return send(404, { error: 'Đơn đã hết hạn' });
      return send(200, { key: o.key, price: o.price, serverTime: Date.now() });
    }

    /* ---------- lookup ---------- */
    if (action === 'lookup') {
      const contact = normContact(body.contact);
      if (contact.length < 4) return send(400, { error: 'Liên hệ quá ngắn' });
      if (await hitLimit('lk:' + ip, 5, 600)) return send(429, { error: 'Thử lại sau 10 phút' });

      const a = await db('HGETALL', 'keys');
      const now = Date.now();
      const found = [];
      for (let i = 0; i < a.length; i += 2) {
        let info; try { info = JSON.parse(a[i + 1]); } catch (_) { continue; }
        if (String(info.contact || '').trim() === contact) {
          // Chỉ trả key đầy đủ cho đúng thiết bị đã mua/kích hoạt
          const d = normDev(device);
          const own = !!d && (info.device === d || info.hwid === d.toUpperCase());
          found.push({ key: own ? a[i] : maskKey(a[i]), masked: !own, exp: info.exp || 0, active: !info.exp || info.exp > now, note: own ? (info.note || '') : '' });
        }
      }
      if (found.length) {
        await secNotify(req, '🔎 Tra cứu key theo liên hệ', [
          '**Liên hệ:** ' + codeStr(contact),
          '**Số key khớp:** ' + found.length,
          '**IP:** ' + ip
        ]);
      }
      return send(200, { found: found.slice(0, 10), serverTime: now });
    }

    /* ================= ADMIN ================= */
    if (action === 'login') {
      if (await hitLimit('login:' + ip, 10, 600)) {
        await secNotify(req, '🚨 Sai mật khẩu admin nhiều lần', [
          '**IP:** ' + ip,
          '**UA:** ' + String(req.headers['user-agent'] || '').slice(0, 120),
          '_Đã chặn 10 phút theo IP._'
        ]);
        return send(429, { error: 'Sai quá nhiều, thử lại sau 10 phút' });
      }
      if (!ADMIN_SECRET || !eq(String(secret || '').trim(), ADMIN_SECRET)) {
        await audit(req, 'guest', 'login_fail', 'ip=' + ip);
        return send(401, { error: 'Sai mật khẩu admin' });
      }
      await db('DEL', 'rl:login:' + ip);
      const cookie = 'p03adm=' + makeSession() + '; HttpOnly; Path=/; SameSite=Lax; Max-Age=' + Math.floor(SESSION_TTL / 1000) + '; Secure';
      res.setHeader('Set-Cookie', cookie);
      await audit(req, 'admin', 'login', 'ip=' + ip);
      return send(200, { ok: true, expiresIn: SESSION_TTL, serverTime: Date.now() });
    }

    if (action === 'logout') {
      res.setHeader('Set-Cookie', 'p03adm=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0; Secure');
      return send(200, { ok: true });
    }

    if (action === 'session') {
      const s = getSession(req);
      return send(200, { admin: !!s, expiresAt: s ? s.exp : 0, serverTime: Date.now() });
    }

    const sess = getSession(req);
    // Khách được đọc script đã công khai (không gửi secret); thêm/sửa/xoá vẫn cần admin
    const publicRead = (action === 'script_list' || action === 'script_get') && !secret;
    if (publicRead && !sess && await hitLimit('scr:' + ip, 60, 60)) return send(429, { error: 'Thử lại sau 1 phút' });
    let secretOk = false;
    if (!sess && secret) {
      // Dùng chung giới hạn với login: 10 lần / 10 phút theo IP
      if (await hitLimit('login:' + ip, 10, 600)) return send(429, { error: 'Sai quá nhiều, thử lại sau 10 phút' });
      secretOk = !!ADMIN_SECRET && eq(String(secret).trim(), ADMIN_SECRET);
      if (secretOk) await db('DEL', 'rl:login:' + ip);
    }
    if (!sess && !secretOk && !publicRead) {
      if (secret) await audit(req, 'guest', 'bad_secret', 'ip=' + ip);
      return send(401, { error: 'Chưa đăng nhập admin' });
    }
    const actor = sess ? 'session' : 'secret';
    const isAdmin = !!sess || secretOk;

    /* ---------- approve ---------- */
    if (action === 'approve') {
      const code = String(body.code || '').trim().toUpperCase();
      const o = JSON.parse((await db('GET', 'order:' + code)) || 'null');
      if (!o) return send(404, { error: 'Không thấy đơn' });
      const ok = await fulfill(code, o, req, 'admin');
      if (!ok) return send(409, { error: 'Đơn đã được duyệt trước đó' });
      await audit(req, actor, 'approve', code);
      return send(200, { key: o.key });
    }

    /* ---------- đơn hàng ---------- */
    if (action === 'order_list') {
      const orders = [];
      for (const c of await db('LRANGE', 'orders', 0, 199)) {
        const o = JSON.parse((await db('GET', 'order:' + c)) || 'null');
        if (!o) continue; // đơn đã hết hạn 24h
        orders.push({ code: c, days: o.days, price: o.price, coupon: o.coupon || '', contact: o.contact || '', created: o.created || 0, key: o.key || '' });
      }
      return send(200, { orders });
    }

    if (action === 'order_cancel') {
      const c = String(body.code || '').trim().toUpperCase();
      const o = JSON.parse((await db('GET', 'order:' + c)) || 'null');
      if (!o) return send(404, { error: 'Không thấy đơn' });
      // Dùng chung khóa với fulfill để không hủy đơn đang được cấp key
      if (!(await db('SET', 'lock:' + c, 1, 'NX', 'EX', 86400))) return send(409, { error: 'Đơn đã được xử lý' });
      await db('DEL', 'order:' + c);
      await db('LREM', 'orders', 0, c);
      if (o.couponReserved) await db('ZREM', 'cpres:' + o.coupon, c);
      await audit(req, actor, 'order_cancel', c);
      return send(200, {});
    }

    /* ---------- script ---------- */
    if (action === 'script_list') {
      const a = await db('HGETALL', 'scripts');
      const scripts = [];
      for (let i = 0; i < a.length; i += 2) {
        try { const { content, ...r } = JSON.parse(a[i + 1]); if (isAdmin || r.status === 'published') scripts.push({ id: a[i], ...r, img: isAdmin || r.imgPublic ? r.img : 0, size: (content || '').length }); } catch (_) { }
      }
      scripts.sort((x, y) => y.updated - x.updated);
      return send(200, { scripts, admin: isAdmin });
    }

    if (action === 'script_get' || action === 'script_delete') {
      const id = String(body.id || '');
      const raw = await db('HGET', 'scripts', id);
      if (!raw || (!isAdmin && JSON.parse(raw).status !== 'published')) return send(404, { error: 'Không thấy script' });
      if (action === 'script_get') {
        const r = JSON.parse(raw);
        return send(200, { script: { id, ...r, img: isAdmin || r.imgPublic ? r.img : 0 } });
      }
      await db('HDEL', 'scripts', id);
      await db('DEL', 'scimg:' + id);
      await audit(req, actor, 'script_delete', id);
      return send(200, {});
    }

    if (action === 'script_save') {
      const text = (v, n) => String(v || '').trim().slice(0, n);
      const content = String(body.content || '');
      const rec = {
        name: text(body.name, 80), description: text(body.description, 500), version: text(body.version, 20),
        url: text(body.url, 300), status: body.status === 'published' ? 'published' : 'draft',
        content, updated: Date.now()
      };
      if (!rec.name) return send(400, { error: 'Thiếu tên script' });
      if (rec.url && !/^https:\/\//i.test(rec.url)) return send(400, { error: 'Link phải bắt đầu bằng https://' });
      if (content.length > 200000) return send(400, { error: 'Nội dung quá 200.000 ký tự' });
      let id = String(body.id || '');
      const old = id ? JSON.parse((await db('HGET', 'scripts', id)) || 'null') : null;
      if (id && !old) return send(404, { error: 'Không thấy script' });
      // image: data URL = ảnh mới, 'remove' = xoá ảnh, bỏ trống = giữ ảnh cũ
      const image = String(body.image || '');
      const newImg = image && image !== 'remove';
      if (newImg && (image.length > 400000 || !/^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/.test(image))) return send(400, { error: 'Ảnh không hợp lệ hoặc quá lớn' });
      if (!id) id = crypto.randomBytes(6).toString('hex');
      rec.img = newImg ? Date.now() : image === 'remove' ? 0 : (old && old.img) || 0;
      rec.imgPublic = body.imgPublic === true;
      if (newImg) await db('SET', 'scimg:' + id, image);
      if (image === 'remove') await db('DEL', 'scimg:' + id);
      await db('HSET', 'scripts', id, JSON.stringify(rec));
      await audit(req, actor, 'script_save', id + ' ' + rec.name);
      return send(200, { id });
    }

    /* ---------- logs / audit ---------- */
    if (action === 'logs') return send(200, { logs: await db('LRANGE', 'log', 0, 19) });

    if (action === 'audit') {
      const raw = await db('LRANGE', 'audit', 0, 99);
      const items = raw.map(s => { try { return JSON.parse(s); } catch (_) { return { raw: s }; } });
      return send(200, { audit: items });
    }

    /* ---------- create ---------- */
    if (action === 'create') {
      const k = newKey();
      const d = Number(days) || 0;
      const info = {
        note: String(note || ''),
        contact: normContact(body.contact),
        exp: d ? Date.now() + d * 864e5 : 0,
        device: '', hwid: '', created: Date.now()
      };
      await save(k, info);
      await audit(req, actor, 'create', k + ' days=' + d + ' note=' + info.note);
      return send(200, { key: k, exp: info.exp });
    }

    /* ---------- list ---------- */
    if (action === 'list') {
      const a = await db('HGETALL', 'keys');
      const now = Date.now();
      const keys = [];
      for (let i = 0; i < a.length; i += 2) {
        let info; try { info = JSON.parse(a[i + 1]); } catch (_) { info = {}; }
        keys.push({ key: a[i], ...info, state: !info.exp ? 'forever' : (info.exp > now ? 'active' : 'expired') });
      }
      return send(200, { keys, serverTime: now });
    }

    /* ---------- revoke ---------- */
    if (action === 'revoke') {
      const k = normKey(key);
      const n = await db('HDEL', 'keys', k);
      if (!n) return send(404, { error: 'Không thấy key' });
      await audit(req, actor, 'revoke', k);
      await secNotify(req, '🗑️ Đã thu hồi key', ['**Key:** ' + codeStr(k), '**Bởi:** ' + actor]);
      return send(200, {});
    }

    /* ---------- reset máy ---------- */
    if (action === 'reset') {
      const k = normKey(key);
      const info = await get(k);
      if (!info) return send(404, { error: 'Không thấy key' });
      const old = info.hwid || info.device || '(trống)';
      info.device = ''; info.hwid = ''; info.resetAt = Date.now();
      await save(k, info);
      await audit(req, actor, 'reset', k + ' old=' + old);
      await notify(req, '🔄 Đổi máy (reset thiết bị)', [
        '**Key:** ' + codeStr(k),
        '**Thiết bị cũ:** ' + codeStr(old),
        '**Bởi:** ' + actor,
        'Khách có thể kích hoạt lại trên máy mới.'
      ], { color: COLOR.info, button: 'Mở trang admin' });
      return send(200, {});
    }

    /* ---------- resend ---------- */
    if (action === 'resend') {
      const k = normKey(key);
      const info = await get(k);
      if (!info) return send(404, { error: 'Không thấy key' });
      await notifyKey(req, k, info, '📨 Gửi lại key bởi admin');
      await audit(req, actor, 'resend', k);
      return send(200, {});
    }

    /* ---------- extend ---------- */
    if (action === 'extend') {
      const k = normKey(key);
      const add = Number(days) || 0;
      if (add <= 0 || add > 3650) return send(400, { error: 'Số ngày không hợp lệ' });
      const info = await get(k);
      if (!info) return send(404, { error: 'Không thấy key' });
      if (!info.exp) return send(400, { error: 'Key vĩnh viễn, không cần gia hạn' });
      const from = Math.max(Date.now(), info.exp);
      info.exp = from + add * 864e5;
      info.warned = 0;
      await save(k, info);
      await audit(req, actor, 'extend', k + ' +' + add + 'd');
      await notifyKey(req, k, info, '⏳ Đã gia hạn key thêm ' + add + ' ngày');
      return send(200, { exp: info.exp });
    }

    /* ---------- coupon ---------- */
    if (action === 'coupon_create') {
      const code = String(body.code || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
      if (code.length < 3) return send(400, { error: 'Mã coupon quá ngắn' });
      if (await db('HEXISTS', 'coupons', code)) return send(409, { error: 'Coupon đã tồn tại' });
      const rec = {
        percent: Math.max(0, Math.min(100, Number(body.percent) || 0)),
        fixed: Math.max(0, Number(body.fixed) || 0),
        minPrice: Math.max(0, Number(body.minPrice) || 0),
        maxUses: Math.max(0, Number(body.maxUses) || 0),
        used: 0,
        exp: Number(body.expDays) > 0 ? Date.now() + Number(body.expDays) * 864e5 : 0,
        note: String(body.note || '').slice(0, 100),
        created: Date.now()
      };
      if (!rec.percent && !rec.fixed) return send(400, { error: 'Cần percent hoặc fixed > 0' });
      await db('HSET', 'coupons', code, JSON.stringify(rec));
      await audit(req, actor, 'coupon_create', code + ' ' + JSON.stringify(rec));
      return send(200, { code, coupon: rec });
    }

    if (action === 'coupon_list') {
      const a = await db('HGETALL', 'coupons');
      const coupons = [];
      for (let i = 0; i < a.length; i += 2) {
        let r; try { r = JSON.parse(a[i + 1]); } catch (_) { r = {}; }
        coupons.push({ code: a[i], ...r });
      }
      return send(200, { coupons });
    }

    if (action === 'coupon_delete') {
      const code = String(body.code || '').trim().toUpperCase();
      const n = await db('HDEL', 'coupons', code);
      if (!n) return send(404, { error: 'Không thấy coupon' });
      await db('DEL', 'cpres:' + code);
      await audit(req, actor, 'coupon_delete', code);
      return send(200, {});
    }

    /* ---------- stats ---------- */
    if (action === 'stats') {
      const now = Date.now();
      const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
      const d0 = dayStart.getTime();
      const d7 = now - 7 * 864e5;
      const d30 = now - 30 * 864e5;

      const salesRaw = await db('LRANGE', 'sales', 0, 1999);
      const stats = { revenueToday: 0, revenue7d: 0, revenue30d: 0, revenueAll: 0, ordersToday: 0, orders7d: 0, orders30d: 0, ordersAll: salesRaw.length };
      for (const s of salesRaw) {
        let r; try { r = JSON.parse(s); } catch (_) { continue; }
        const p = Number(r.price) || 0, t = Number(r.t) || 0;
        stats.revenueAll += p;
        if (t >= d30) stats.revenue30d += p;
        if (t >= d7) stats.revenue7d += p;
        if (t >= d0) { stats.revenueToday += p; stats.ordersToday++; }
        if (t >= d7) stats.orders7d++;
        if (t >= d30) stats.orders30d++;
      }

      const a = await db('HGETALL', 'keys');
      let active = 0, expired = 0, forever = 0, unused = 0, expiring = 0;
      for (let i = 0; i < a.length; i += 2) {
        let info; try { info = JSON.parse(a[i + 1]); } catch (_) { continue; }
        if (!info.exp) forever++;
        else if (info.exp > now) { active++; if (info.exp - now <= WARN_WITHIN) expiring++; }
        else expired++;
        if (!info.hwid && !info.device) unused++;
      }
      return send(200, {
        serverTime: now,
        revenue: { today: stats.revenueToday, d7: stats.revenue7d, d30: stats.revenue30d, all: stats.revenueAll },
        orders: { today: stats.ordersToday, d7: stats.orders7d, d30: stats.orders30d, all: stats.ordersAll },
        keys: { total: a.length / 2, active, expired, forever, unused, expiring }
      });
    }

    /* ---------- run_expiry / run_backup / backup_get ---------- */
    if (action === 'run_expiry') {
      const n = await runExpiry(req);
      await audit(req, actor, 'run_expiry', 'warned=' + n);
      return send(200, { warned: n });
    }

    if (action === 'run_backup') {
      const n = await runBackup(req);
      await audit(req, actor, 'run_backup', 'keys=' + n);
      return send(200, { backedUp: n });
    }

    if (action === 'backup_get') {
      const raw = await db('GET', 'backup:last');
      const at = await db('GET', 'backup:at');
      return send(200, { backup: raw || null, at: Number(at) || 0 });
    }

    return send(400, { error: 'Lệnh không hợp lệ' });
  } catch (e) {
    console.error('KEY_API_ERROR:', e && e.message, e && e.stack);
    return send(500, { error: 'Lỗi máy chủ' });
  }
};
