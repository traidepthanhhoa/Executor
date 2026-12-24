const { execSync } = require('child_process');
const fs = require('fs');

// ====== CẤU HÌNH ======
const FILE = 'executor.json';
const SITE_URL = 'https://www.phuc03.xyz/';
const PING_ID = '1551498631201300513';
const PING_TYPE = 'role'; // 'role' nếu ID là Role, 'user' nếu ID là người dùng

// Chuột phải (hoặc nhấn giữ) server / kênh -> Sao chép ID
const GUILD_ID = '1551489921007485048';        // ID server
const DONATE_CHANNEL = '1551491266938798170';  // ID kênh #donate
const PREMIUM_CHANNEL = '1585567565042950174'; // ID kênh #premium
const SHOP_URL = 'https://shyun.shop/?ref=PHUC03'; // dùng khi chưa điền kênh premium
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

const channelUrl = (id) =>
  GUILD_ID && id ? `https://discord.com/channels/${GUILD_ID}/${id}` : null;
const linkButton = (label, emoji, url) =>
  ({ type: 2, style: 5, label, emoji: { name: emoji }, url });

const donateUrl = channelUrl(DONATE_CHANNEL);
const buttons = [linkButton('Download', '⬇️', SITE_URL)];
if (donateUrl) buttons.push(linkButton('Donate', '💖', donateUrl));
buttons.push(linkButton('Premium', '👑', channelUrl(PREMIUM_CHANNEL) || SHOP_URL));

const support = [
  DONATE_CHANNEL && `💖 Ủng hộ tại <#${DONATE_CHANNEL}>`,
  PREMIUM_CHANNEL && `👑 Mua premium tại <#${PREMIUM_CHANNEL}>`
].filter(Boolean).join('\n');

const now = Math.floor(Date.now() / 1000);

// Giới hạn danh sách để không vượt quá độ dài embed của Discord
let list = updated.slice(0, 30).map((name) => `> ✅ **${name.slice(0, 80)}**`).join('\n');
if (updated.length > 30) list += `\n> … và ${updated.length - 30} executor khác`;

const payload = {
  username: 'Phuc03 Executor Bot',
  content: mention,
  allowed_mentions,
  embeds: [
    {
      title: '🚀 Executor đã được cập nhật!',
      url: SITE_URL,
      color: 0xffc93c,
      description: `${list}\n\nBấm **Download** bên dưới để tải bản mới.` +
        (support ? `\n\n${support}` : ''),
      fields: [
        { name: '📦 Số lượng', value: `${updated.length} executor`, inline: true },
        { name: '🕒 Cập nhật', value: `<t:${now}:R>`, inline: true }
      ],
      footer: { text: 'Phuc03 Executor Hub' },
      timestamp: new Date().toISOString()
    }
  ],
  components: [{ type: 1, components: buttons }]
};

(async () => {
  const url = new URL(process.env.WEBHOOK);
  url.searchParams.set('with_components', 'true'); // cần để webhook thường hiện nút
  const r = await fetch(url, {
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
