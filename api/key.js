// file: api/key.js
const crypto = require('crypto');
const LINKS = require('./_links');

/* ===== Biến môi trường (Vercel → Settings → Environment Variables, Visibility: Secret) ===== */
const KV_URL   = process.env.PREMIUM_KEY_KV_REST_API_URL;
const KV_TOKEN = process.env.PREMIUM_KEY_KV_REST_API_TOKEN;
const WEBHOOK  = process.env.DISCORD_WEBHOOK_URL || '';
const PING     = process.env.DISCORD_PING || '';
const APP_BASE_URL = (process.env.APP_BASE_URL || '').replace(/\/$/, '');

/* ===== Ký tự đặc biệt tạo bằng mã, không gõ trực tiếp ===== */
const BT    = String.fromCharCode(96);          // dấu backtick đơn
const FENCE = BT + BT + BT;                     // khối code của Discord
const codeStr = v => BT + v + BT;               // inline code của Discord

/* ===== Hằng số ===== */
const COLOR = { wait: 0xffd54a, ok: 0x3ddc84, err: 0xff5a5a, info: 0x8fc0ff };
const PLANS = { 7: 10000, 30: 35000 };          // số ngày: giá (đ)
const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

/* ===== Tiện ích ===== */
const normKey  = v => String(v || '').trim().toUpperCase();
const normDev  = v => String(v || '').trim().slice(0, 64);
const normHwid = v => String(v || '').trim().toUpperCase().slice(0, 64);
const maskKey  = k => (!k ? '' : k.slice(0, 8) + '…' + k.slice(-4));
const money    = n => Number(n || 0).toLocaleString('vi-VN') + 'đ';
const newKey   = () => 'P03-' + crypto.randomBytes(8).toString('hex').toUpperCase();

function baseUrl(req) {
  if (APP_BASE_URL) return APP_BASE_URL;
  const h = (req && req.headers) || {};
  const host  = String(h['x-forwarded-host'] || h.host || '').split(',')[0].trim();
  const proto = String(h['x-forwarded-proto'] || 'https').split(',')[0].trim();
  return host ? proto + '://' + host : '';
}

function parseBody(req) {
  let b = req.body;
  if (typeof b === 'string') {
    try { b = JSON.parse(b); } catch (_) { return null; }
  }
  return b && typeof b === 'object' ? b : null;
}

/* ===== Discord webhook ===== */
async function notify(req, title, lines = [], { color = COLOR.info, button = '' } = {}) {
  if (!WEBHOOK) return;
  const base = baseUrl(req);
  const url  = base ? base + '/admin.html' : '';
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
  if (button && url) {
    payload.components = [{ type: 1, components: [{ type: 2, style: 5, label: button, url }] }];
  }

  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 2500);
  try {
    await fetch(WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal
    });
  } catch (_) { /* lỗi webhook không được làm hỏng API */ }
  finally { clearTimeout(t); }
}

/* ===== Upstash Redis REST ===== */
async function db(...cmd) {
  if (!KV_URL || !KV_TOKEN) throw new Error('Thiếu biến KV trên server');
  const r = await fetch(KV_URL, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + KV_TOKEN },
    body: JSON.stringify(cmd)
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

/* ===== Gửi thông tin key lên Discord ===== */
async function notifyKey(req, k, info, title, color = COLOR.ok) {
  const exp = !info.exp
    ? 'Vĩnh viễn'
    : (info.exp > Date.now()
        ? new Date(info.exp).toLocaleString('vi-VN')
        : 'Đã hết hạn ' + new Date(info.exp).toLocaleString('vi-VN'));
  await notify(req, title, [
    '**Key:** ' + codeStr(k),
    '**Ghi chú:** ' + (info.note || '(không có)'),
    '**Hạn dùng:** ' + exp,
    '**HWID:** ' + (info.hwid || '(chưa kích hoạt)'),
    '**ID cũ:** ' + (info.device || '(không có)')
  ], { color, button: 'Mở trang admin' });
}

/* ===== Cấp key cho một đơn (chỉ 1 lần nhờ lock NX) ===== */
async function fulfill(code, order, req, source = 'auto') {
  if (!(await db('SET', 'lock:' + code, 1, 'NX', 'EX', 86400))) return false;
  order.key = newKey();
  const data = {
    note: code,
    exp: Date.now() + order.days * 864e5,
    device: normDev(order.device),
    hwid: normHwid(order.hwid),
    created: Date.now()
  };
  await db('HSET', 'keys', order.key, JSON.stringify(data));
  await db('SET', 'order:' + code, JSON.stringify(order), 'EX', 86400);

  await notify(req, '✅ Đã cấp key · ' + code, [
    '**Nguồn:** ' + (source === 'admin' ? 'Admin duyệt tay' : 'ZaloPay tự khớp'),
    '**Gói:** ' + order.days + ' ngày — ' + money(order.price),
    '**Key:** ' + codeStr(order.key),
    '**HWID:** ' + (data.hwid || '(trống)')
  ], { color: COLOR.ok, button: 'Quản lý key' });

  return true;
}

/* ===== Handler chính ===== */
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const send = (code, data) => res.status(code).json(data);

  if (req.method === 'GET') return send(200, { ok: true, service: 'key-api' });
  if (req.method !== 'POST') return send(405, { error: 'Sai phương thức' });

  try {
    /* ---------- Nhánh 1: thông báo chuyển khoản từ điện thoại ZaloPay ---------- */
    const ns = req.headers['x-notify-secret'];
    if (ns !== undefined) {
      if (!process.env.NOTIFY_SECRET || ns !== process.env.NOTIFY_SECRET) return send(401, {});
      let raw = req.body;
      if (typeof raw !== 'string') raw = raw == null ? '' : JSON.stringify(raw);
      const text = String(raw).slice(0, 500).normalize('NFC');
      await db('LPUSH', 'log', text);
      await db('LTRIM', 'log', 0, 19);

      const code = (text.match(/P3[0-9A-F]{6}/i) || [''])[0].toUpperCase();
      const amounts = [...text.matchAll(/(\d[\d.,]*)\s*(?:đ|₫|vnd)/gi)]
        .map(m => Number(m[1].replace(/\D/g, ''))).filter(Boolean);
      const order = code ? JSON.parse((await db('GET', 'order:' + code)) || 'null') : null;

      let done = false;
      if (order && /nhận|received|\+/i.test(text) && amounts.length && Math.min(...amounts) >= order.price) {
        done = await fulfill(code, order, req, 'auto');
      }

      const bodyBlock = FENCE + '\n' + text.slice(0, 900) + '\n' + FENCE;
      await notify(
        req,
        done ? '💰 Thanh toán khớp đơn ' + code + ' — đã tự cấp key'
             : (code ? '💰 Có thông báo CK cho ' + code + ' (chưa khớp điều kiện)'
                     : '💰 Có thông báo chuyển khoản (không thấy mã đơn)'),
        [bodyBlock],
        { color: done ? COLOR.ok : COLOR.wait, button: 'Mở trang admin' }
      );
      return send(200, {});
    }

    /* ---------- Nhánh 2: request JSON từ web/admin ---------- */
    const body = parseBody(req);
    if (!body) return send(400, { error: 'Body không hợp lệ' });

    const { action, key, device, hwid, secret, days, note } = body;
    const PUBLIC_ACTIONS = ['check', 'order', 'status'];

    /* Rate limit cho lệnh công khai: 40 lần/phút/IP */
    if (PUBLIC_ACTIONS.includes(action)) {
      const rl = 'rl:' + String(req.headers['x-forwarded-for'] || '').split(',')[0];
      const n = await db('INCR', rl);
      if (n === 1) await db('EXPIRE', rl, 60);
      if (n > 40) return send(429, { error: 'Thử lại sau 1 phút' });
    }

    const get  = async k => JSON.parse((await db('HGET', 'keys', k)) || 'null');
    const save = (k, v) => db('HSET', 'keys', k, JSON.stringify(v));

    /* ---------- Kích hoạt key ---------- */
    if (action === 'check') {
      const k = normKey(key);
      const info = await get(k);
      if (!info) return send(403, { error: 'Key không tồn tại' });
      if (info.exp && Date.now() > info.exp) return send(403, { error: 'Key đã hết hạn' });

      const d = normDev(device);
      const h = normHwid(hwid);
      if (!d && !h) return send(400, { error: 'Thiếu mã thiết bị' });

      if (info.hwid) {
        const okHw  = h && h === info.hwid;
        const okOld = d && info.device && d === info.device;
        if (!okHw && !okOld) {
          if (await db('SET', 'alert:dev:' + k, 1, 'NX', 'EX', 600)) {
            await notify(req, '⚠️ Có máy khác thử kích hoạt key', [
              '**Key:** ' + codeStr(maskKey(k)),
              '**HWID gửi lên:** ' + codeStr(h || '(trống)'),
              '**HWID đã gắn:** ' + codeStr(info.hwid),
              '**ID cũ gửi lên:** ' + codeStr(d || '(trống)')
            ], { color: COLOR.err, button: 'Mở trang admin' });
          }
          return send(403, { error: 'Key đã dùng trên thiết bị khác' });
        }
      } else if (info.device) {
        if (d !== info.device && h !== info.device) {
          return send(403, { error: 'Key đã dùng trên thiết bị khác' });
        }
        if (h) { info.hwid = h; await save(k, info); }
      } else {
        info.hwid = h || (/^HW-/i.test(d) ? d.toUpperCase() : '');
        info.device = d || h;
        await save(k, info);
      }
      return send(200, { exp: info.exp, links: LINKS });
    }

    /* ---------- Tạo đơn hàng ---------- */
    if (action === 'order') {
      const { plan } = body;
      if (!has(PLANS, plan) || !device) return send(400, { error: 'Gói không hợp lệ' });

      const code  = 'P3' + crypto.randomBytes(3).toString('hex').toUpperCase();
      const token = crypto.randomBytes(16).toString('hex');
      const order = {
        days: Number(plan),
        price: PLANS[plan],
        token,
        device: normDev(device),
        hwid: normHwid(hwid),
        key: ''
      };
      await db('SET', 'order:' + code, JSON.stringify(order), 'EX', 86400);

      await notify(req, '🟡 Đơn mới chờ chuyển khoản · ' + code, [
        '**Gói:** ' + order.days + ' ngày — ' + money(order.price),
        '**Nội dung CK:** ' + codeStr(code),
        '**HWID khách:** ' + (order.hwid || '(trống)'),
        '**ID khách:** ' + (order.device || '(trống)'),
        '_Đơn tự hết hạn sau 24 giờ. Duyệt tay ở trang admin hoặc để ZaloPay tự khớp._'
      ], { color: COLOR.wait, button: 'Mở trang admin để duyệt' });

      return send(200, { code, token, price: PLANS[plan] });
    }

    /* ---------- Kiểm tra trạng thái đơn ---------- */
    if (action === 'status') {
      const o = JSON.parse((await db('GET', 'order:' + body.code)) || 'null');
      if (!o || o.token !== body.token) return send(404, { error: 'Đơn đã hết hạn' });
      return send(200, { key: o.key });
    }

    /* ---------- Từ đây là lệnh admin ---------- */
    const pass = (process.env.ADMIN_SECRET || '').trim();
    if (!pass) return send(401, { error: 'Server chưa có ADMIN_SECRET' });
    if (String(secret || '').trim() !== pass) return send(401, { error: 'Sai mật khẩu admin' });

    if (action === 'approve') {
      const code = String(body.code || '').trim().toUpperCase();
      const o = JSON.parse((await db('GET', 'order:' + code)) || 'null');
      if (!o) return send(404, { error: 'Không thấy đơn' });
      await fulfill(code, o, req, 'admin');
      return send(200, {});
    }

    if (action === 'logs') {
      return send(200, { logs: await db('LRANGE', 'log', 0, 19) });
    }

    if (action === 'create') {
      const k = newKey();
      const d = Number(days) || 0;             // 0 = vĩnh viễn
      await save(k, {
        note: String(note || ''),
        exp: d ? Date.now() + d * 864e5 : 0,
        device: '',
        hwid: '',
        created: Date.now()
      });
      return send(200, { key: k });
    }

    if (action === 'list') {
      const a = await db('HGETALL', 'keys');
      const keys = [];
      for (let i = 0; i < a.length; i += 2) keys.push({ key: a[i], ...JSON.parse(a[i + 1]) });
      return send(200, { keys });
    }

    if (action === 'revoke') {
      const k = normKey(key);
      const n = await db('HDEL', 'keys', k);
      if (!n) return send(404, { error: 'Không thấy key' });
      return send(200, {});
    }

    if (action === 'reset') {
      const k = normKey(key);
      const info = await get(k);
      if (!info) return send(404, { error: 'Không thấy key' });
      const old = info.hwid || info.device || '(trống)';
      info.device = '';
      info.hwid = '';
      info.resetAt = Date.now();
      await save(k, info);

      await notify(req, '🔄 Đổi máy (reset thiết bị)', [
        '**Key:** ' + codeStr(k),
        '**Thiết bị cũ:** ' + codeStr(old),
        'Khách có thể kích hoạt lại trên máy mới.'
      ], { color: COLOR.info, button: 'Mở trang admin' });

      return send(200, {});
    }

    if (action === 'resend') {
      const k = normKey(key);
      const info = await get(k);
      if (!info) return send(404, { error: 'Không thấy key' });
      await notifyKey(req, k, info, '📨 Gửi lại key bởi admin');
      return send(200, {});
    }

    return send(400, { error: 'Lệnh không hợp lệ' });
  } catch (e) {
    console.error('KEY_API_ERROR:', e && e.message, e && e.stack);
    return send(500, { error: 'Lỗi máy chủ', detail: e && e.message });
  }
};
