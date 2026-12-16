const { execSync } = require('child_process');
const fs = require('fs');

// ====== CẤU HÌNH ======
const FILE = 'executor.json';
const SITE_URL = 'https://www.phuc03.xyz//';
const PING_ID = '1551498631201300513';
const PING_TYPE = 'role'; // 'role' nếu ID là Role, 'user' nếu ID là người dùng
// ======================

let oldData = {};
try {
  oldData = JSON.parse(execSync(`git show ${process.env.BEFORE}:${FILE}`).toString());
} catch (e) {
  console.log('Không đọc được bản cũ, bỏ qua:', e.message);
}

const newData = JSON.parse(fs.readFileSync(FILE, 'utf8'));

const updated = Object.entries(newData)
  .filter(([id, v]) => oldData[id] && oldData[id].pc === true && v.pc === false)
  .map(([id, v]) => String(v.name || id).replace(/`/g, "'"));

console.log('Executor vừa chuyển true -> false:', updated);

if (!process.env.WEBHOOK) {
  console.error('Thiếu secret DISCORD_WEBHOOK');
  process.exit(1);
}

if (!updated.length) {
  console.log('Không có executor nào cần báo.');
  process.exit(0);
}

const mention = PING_TYPE === 'role' ? `<@&${PING_ID}>` : `<@${PING_ID}>`;
const allowed_mentions = PING_TYPE === 'role'
  ? { parse: [], roles: [PING_ID] }
  : { parse: [], users: [PING_ID] };

const now = Math.floor(Date.now() / 1000);

const payload = {
  username: 'Phuc03 Executor Bot',
  content: mention,
  allowed_mentions,
  embeds: [
    {
      title: '🔔 Executor đã được cập nhật',
      url: SITE_URL,
      color: 0x5865f2,
      description:
        'Các executor dưới đây vừa có bản cập nhật mới:\n' +
        '```\n' + updated.join('\n') + '\n```' +
        `[👉 Truy cập web để tải bản mới](${SITE_URL})`,
      fields: [
        { name: '📦 Số lượng', value: String(updated.length), inline: true },
        { name: '🕒 Thời gian', value: `<t:${now}:F>\n(<t:${now}:R>)`, inline: true }
      ],
      footer: { text: 'Phuc03 Executor Hub' },
      timestamp: new Date().toISOString()
    }
  ]
};

(async () => {
  const r = await fetch(process.env.WEBHOOK, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  console.log('Discord status:', r.status);
  if (!r.ok) {
    console.error(await r.text());
    process.exit(1);
  }
})();
