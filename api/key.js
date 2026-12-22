
const crypto = require('crypto');
const LINKS = require('./_links');
const URL_ = process.env.PREMIUM_KEY_KV_REST_API_URL;
const TOKEN = process.env.PREMIUM_KEY_KV_REST_API_TOKEN;
async function db(...cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

const PLANS = { 7: 10000, 30: 35000 }; // số ngày: giá
const newKey = () => 'P03-' + crypto.randomBytes(8).toString('hex').toUpperCase();

async function fulfill(code, order) {
  // NX: mỗi đơn chỉ cấp đúng một key
  if (!(await db('SET', 'lock:' + code, 1, 'NX', 'EX', 86400))) return;
  order.key = newKey();
  await db('HSET', 'keys', order.key, JSON.stringify({ note: code, exp: Date.now() + order.days * 864e5, device: order.device }));
  await db('SET', 'order:' + code, JSON.stringify(order), 'EX', 86400);
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const send = (code, data) => res.status(code).json(data);
  if (req.method !== 'POST') return send(405, { error: 'Sai phương thức' });
  try {
    // Điện thoại chuyển thông báo ZaloPay về (nội dung dạng text)
    const ns = req.headers['x-notify-secret'];
    if (ns !== undefined) {
      if (!process.env.NOTIFY_SECRET || ns !== process.env.NOTIFY_SECRET) return send(401, {});
      const text = String(req.body || '').slice(0, 500).normalize('NFC');
      await db('LPUSH', 'log', text); await db('LTRIM', 'log', 0, 19);
      const code = (text.match(/P3[0-9A-F]{6}/i) || [''])[0].toUpperCase();
      // Lấy số tiền NHỎ NHẤT để lời nhắn ghi số giả không qua mặt được
      const money = [...text.matchAll(/(\d[\d.,]*)\s*(?:đ|₫|vnd)/gi)].map(m => Number(m[1].replace(/\D/g, ''))).filter(Boolean);
      const order = code && JSON.parse((await db('GET', 'order:' + code)) || 'null');
      if (order && /nhận|received|\+/i.test(text) && money.length && Math.min(...money) >= order.price) await fulfill(code, order);
      return send(200, {});
    }

    const { action, key, device, secret, days, note } = req.body || {};

    // Chống dò key / mật khẩu: 20 lần mỗi phút mỗi IP
    const rl = 'rl:' + String(req.headers['x-forwarded-for'] || '').split(',')[0];
    const n = await db('INCR', rl);
    if (n === 1) await db('EXPIRE', rl, 60);
    if (n > 40) return send(429, { error: 'Thử lại sau 1 phút' });

    const get = async k => JSON.parse((await db('HGET', 'keys', k)) || 'null');
    const save = (k, v) => db('HSET', 'keys', k, JSON.stringify(v));

    if (action === 'check') {
      const k = String(key || '').trim().toUpperCase();
      const info = await get(k);
      if (!info) return send(403, { error: 'Key không tồn tại' });
      if (info.exp && Date.now() > info.exp) return send(403, { error: 'Key đã hết hạn' });
      if (!device) return send(400, { error: 'Thiếu mã thiết bị' });
      if (info.device && info.device !== device) return send(403, { error: 'Key đã dùng trên thiết bị khác' });
      if (!info.device) { info.device = String(device).slice(0, 64); await save(k, info); }
      return send(200, { exp: info.exp, links: LINKS });
    }

    if (action === 'order') {
      const { plan } = req.body;
      if (!Object.hasOwn(PLANS, plan) || !device) return send(400, { error: 'Gói không hợp lệ' });
      const code = 'P3' + crypto.randomBytes(3).toString('hex').toUpperCase();
      const token = crypto.randomBytes(16).toString('hex');
      await db('SET', 'order:' + code, JSON.stringify({ days: Number(plan), price: PLANS[plan], token, device: String(device).slice(0, 64), key: '' }), 'EX', 86400);
      return send(200, { code, token, price: PLANS[plan] });
    }
    if (action === 'status') {
      const o = JSON.parse((await db('GET', 'order:' + req.body.code)) || 'null');
      if (!o || o.token !== req.body.token) return send(404, { error: 'Đơn đã hết hạn' });
      return send(200, { key: o.key });
    }

    // Từ đây là lệnh admin
    const pass = (process.env.ADMIN_SECRET || '').trim();
if (!pass) return send(401, { error: 'Server chưa có ADMIN_SECRET' });
if (String(secret || '').trim() !== pass) return send(401, { error: 'Sai mật khẩu admin' });

    if (action === 'approve') {
      const code = String(req.body.code || '').trim().toUpperCase();
      const o = JSON.parse((await db('GET', 'order:' + code)) || 'null');
      if (!o) return send(404, { error: 'Không thấy đơn' });
      await fulfill(code, o);
      return send(200, {});
    }
    if (action === 'logs') return send(200, { logs: await db('LRANGE', 'log', 0, 19) });
    if (action === 'create') {
      const k = newKey();
      const d = Number(days) || 0; // 0 = vĩnh viễn
      await save(k, { note: String(note || ''), exp: d ? Date.now() + d * 864e5 : 0, device: '' });
      return send(200, { key: k });
    }
    if (action === 'list') {
      const a = await db('HGETALL', 'keys'), keys = [];
      for (let i = 0; i < a.length; i += 2) keys.push({ key: a[i], ...JSON.parse(a[i + 1]) });
      return send(200, { keys });
    }
    if (action === 'revoke') { await db('HDEL', 'keys', key); return send(200, {}); }
    if (action === 'reset') {
      const info = await get(key);
      if (info) { info.device = ''; await save(key, info); }
      return send(200, {});
    }
    return send(400, { error: 'Lệnh không hợp lệ' });
  } catch (e) {
    console.error(e);
    return send(500, { error: 'Lỗi máy chủ' });
  }
};
