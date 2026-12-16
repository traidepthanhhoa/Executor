const { execSync } = require('child_process');
const fs = require('fs');

const FILE = 'executor.json';

let oldData = {};
try {
  oldData = JSON.parse(execSync(`git show ${process.env.BEFORE}:${FILE}`).toString());
} catch (e) {
  console.log('Không đọc được bản cũ, bỏ qua:', e.message);
}

const newData = JSON.parse(fs.readFileSync(FILE, 'utf8'));

const updated = Object.entries(newData)
  .filter(([id, v]) => oldData[id] && oldData[id].pc === true && v.pc === false)
  .map(([id, v]) => v.name || id);

console.log('Executor vừa chuyển true -> false:', updated);

if (!process.env.WEBHOOK) {
  console.error('Thiếu secret DISCORD_WEBHOOK');
  process.exit(1);
}

if (updated.length) {
  fetch(process.env.WEBHOOK, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: `🔔 **Executor đã update:** ${updated.join(', ')}\nTải bản mới: https://kenhmatchat-executor.vercel.app/`
    })
  }).then(r => console.log('Discord status:', r.status));
}
