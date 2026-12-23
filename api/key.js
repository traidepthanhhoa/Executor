// file: api/key.js
const crypto = require('crypto');
const LINKS = require('./_links');
const URL_ = process.env.PREMIUM_KEY_KV_REST_API_URL;
const TOKEN = process.env.PREMIUM_KEY_KV_REST_API_TOKEN;

/* Tuỳ chọn: nếu muốn ép domain cố định, đặt biến server-side APP_BASE_URL trên Vercel (Visibility: Secret) */
const APP_BASE_URL = process.env.APP_BASE_URL || '';

function baseUrl(req) {
  if (APP_BASE_URL) return APP_BASE_URL.replace(/\/$/, '');
  const host = (req.headers['x-forwarded-host'] || req.headers.host || '').split(',')[0].trim();
  const proto = (req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  return host ? proto + '://' + host : '';
}

const WEBHOOK = process.env.DISCORD_WEBHOOK_URL || '';
const PING = process.env.DISCORD_PING || '';
const COLOR = { wait: 0xffd54a, ok: 0x3ddc84, err: 0xff5a5a, info: 0x8fc0ff };

async function notify(req, title, lines = [], { color = COLOR.info, button = '' } = {}) {
  if (!WEBHOOK) return;
  const desc = lines.filter(Boolean).join('\n').slice(0, 4000);
  const url = baseUrl(req) + '/admin.html';
  const payload = {
    username: 'Phuc03 Bot',
    content: PING || undefined,
    allowed_mentions: PING ? { parse: ['roles', 'users'] } : { parse: [] },
    embeds: [{
      title: String(title).slice(0, 250),
      url,
      description: desc || undefined,
      color,
      timestamp: new Date().toISOString(),
      footer: { text: 'Phuc03 Premium' }
    }]
  };
  if (button) payload.components = [{ type: 1, components: [{ type: 2, style: 5, label: button, url }] }];
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 2500);
  try {
    await fetch(WEBHOOK, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctrl.signal });
  } catch (_) { }
  finally { clearTimeout(t); }
}

async function db(...cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify(cmd) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

const PLANS = { 7: 10000, 30: 35000 };
const newKey = () => 'P03-' + crypto.randomBytes(8).toString('hex').toUpperCase();

const normKey  = v => String(v || '').trim().toUpperCase();
const normDev  = v => String(v || '').trim().slice(0, 64);
const normHwid = v => String(v || '').trim().toUpperCase().slice(0, 64);
const maskKey  = k => !k ? '' : k.slice(0, 8) + '…' + k.slice(-4);
const money    = n => Number(n || 0).toLocaleString('vi-VN') + 'đ';

async function notifyKey(req, k, info, title, color = COLOR.ok) {
  const exp = !info.exp ? 'Vĩnh viễn' : (info.exp > Date.now()
    ? new Date(info.exp).toLocaleString('vi-VN')
    : 'Đã hết hạn ' + new Date(info.exp).toLocaleString('vi-VN'));
  await notify(req, title, [
    '**Key:** `' + k + '`',
    '**Ghi chú:** ' + (info.note || '(không có)'),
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
    '**Key:** `' + order.key + '`',
    '**HWID:** ' + (data.hwid || '(trống)')
  ], { color: COLOR.ok, button: 'Quản lý key' });
  return true;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const send = (code, data) => res.status(code).json(data);
  if (req.method !== 'POST') return send(405, { error: 'Sai phương thức' });
  try {
    const ns = req.headers['x-notify-secret'];
    if (ns !== undefined) {
      if (!process.env.NOTIFY_SECRET || ns !== process.env.NOTIFY_SECRET) return send(401, {});
      const text = String(req.body || '').slice(0, 500).normalize('NFC');
      await db('LPUSH', 'log', text); await db('LTRIM', 'log', 0, 19);
      const code = (text.match(/P3[0-9A-F]{6}/i) || [''])[0].toUpperCase();
      const amounts = [...text.matchAll(/(\d[\d.,]*)\s*(?:đ|₫|vnd)/gi)].map(m => Number(m[1].replace(/\D/g, ''))).filter(Boolean);
      const order = code && JSON.parse((await db('GET', 'order:' + code)) || 'null');
      let done = false;
      if (order && /nhận|received|\+/i.test(text) && amounts.length && Math.min(...amounts) >= order.price) {
        done = await fulfill(code, order, req, 'auto');
      }
      await notify(
        req,
        done ? '💰 Thanh toán khớp đơn ' + code + ' — đã tự cấp key'
             : (code ? '💰 Có thông báo CK cho ' + code + ' (chưa khớp điều kiện)'
                     : '💰 Có thông báo chuyển khoản (không thấy mã đơn)'),
        ['
